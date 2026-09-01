package com.saludapp.billing

import android.app.Activity
import android.os.Handler
import android.os.Looper
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

class PasoBillingModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), PurchasesUpdatedListener {

  private val main = Handler(Looper.getMainLooper())
  private val client: BillingClient = BillingClient.newBuilder(reactContext)
    .setListener(this)
    .enablePendingPurchases(
      PendingPurchasesParams.newBuilder().enableOneTimeProducts().build(),
    )
    .enableAutoServiceReconnection()
    .build()

  private data class Waiter(
    val run: (BillingClient) -> Unit,
    val onError: (String, String) -> Unit,
  )

  private val detailsById = LinkedHashMap<String, ProductDetails>()
  private var connecting = false
  private val readyQueue = ArrayList<Waiter>()
  private var purchasePromise: Promise? = null

  override fun getName() = "PasoBilling"

  @ReactMethod
  fun addListener(@Suppress("UNUSED_PARAMETER") eventName: String) {
  }

  @ReactMethod
  fun removeListeners(@Suppress("UNUSED_PARAMETER") count: Int) {
  }

  @ReactMethod
  fun getProducts(subscriptionIds: ReadableArray, inAppIds: ReadableArray, promise: Promise) {
    runOnMain {
      withClient(promise) { billing ->
        val subs = readableIds(subscriptionIds)
        val inapps = readableIds(inAppIds)
        queryDetails(billing, BillingClient.ProductType.SUBS, subs) { subDetails, subError ->
          if (subError != null) {
            promise.reject("PRODUCTS", subError)
            return@queryDetails
          }
          queryDetails(billing, BillingClient.ProductType.INAPP, inapps) { inappDetails, inappError ->
            if (inappError != null) {
              promise.reject("PRODUCTS", inappError)
              return@queryDetails
            }
            detailsById.clear()
            val merged = ArrayList<ProductDetails>()
            merged.addAll(subDetails)
            merged.addAll(inappDetails)
            merged.forEach { detailsById[it.productId] = it }
            promise.resolve(toProductArray(merged))
          }
        }
      }
    }
  }

  @ReactMethod
  fun getActivePurchases(promise: Promise) {
    runOnMain {
      withClient(promise) { billing ->
        queryPurchases(billing, BillingClient.ProductType.SUBS) { subs, subError ->
          if (subError != null) {
            promise.reject("PURCHASES", subError)
            return@queryPurchases
          }
          queryPurchases(billing, BillingClient.ProductType.INAPP) { inapps, inappError ->
            if (inappError != null) {
              promise.reject("PURCHASES", inappError)
              return@queryPurchases
            }
            val all = ArrayList<Purchase>()
            all.addAll(subs)
            all.addAll(inapps)
            acknowledgeUnacked(billing, all)
            promise.resolve(toPurchaseArray(all))
          }
        }
      }
    }
  }

  @ReactMethod
  fun purchase(productId: String, promise: Promise) {
    runOnMain {
      val activity = foregroundActivity()
      if (activity == null) {
        promise.reject("NO_ACTIVITY", "No hay una Activity para abrir Google Play.")
        return@runOnMain
      }
      if (purchasePromise != null) {
        promise.reject("BUSY", "Ya hay una compra en curso.")
        return@runOnMain
      }
      withClient(promise) { billing ->
        val cached = detailsById[productId]
        if (cached != null) {
          launchPurchase(billing, cached, promise)
          return@withClient
        }
        val type =
          if (productId == "paso_plus_lifetime") BillingClient.ProductType.INAPP
          else BillingClient.ProductType.SUBS
        queryDetails(billing, type, listOf(productId)) { details, error ->
          if (error != null) {
            promise.reject("PRODUCTS", error)
            return@queryDetails
          }
          val found = details.firstOrNull()
          if (found == null) {
            promise.reject("PRODUCTS", "Producto no disponible en Google Play.")
            return@queryDetails
          }
          detailsById[found.productId] = found
          launchPurchase(billing, found, promise)
        }
      }
    }
  }

  override fun onPurchasesUpdated(result: BillingResult, purchases: MutableList<Purchase>?) {
    val pending = purchasePromise
    purchasePromise = null
    if (result.responseCode == BillingClient.BillingResponseCode.OK && purchases != null) {
      acknowledgeUnacked(client, purchases)
      emitPurchases(purchases)
      pending?.resolve(toPurchaseArray(purchases))
      return
    }
    if (result.responseCode == BillingClient.BillingResponseCode.USER_CANCELED) {
      pending?.reject("CANCELED", "Compra cancelada")
      return
    }
    if (result.responseCode == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
      pending?.resolve(Arguments.createArray())
      return
    }
    pending?.reject("BILLING_${result.responseCode}", result.debugMessage ?: "Error de Google Play")
  }

  private fun launchPurchase(billing: BillingClient, details: ProductDetails, promise: Promise) {
    val activity = foregroundActivity()
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "No hay una Activity para abrir Google Play.")
      return
    }
    val productParams = BillingFlowParams.ProductDetailsParams.newBuilder()
      .setProductDetails(details)
    val offerToken = details.subscriptionOfferDetails?.firstOrNull()?.offerToken
    if (offerToken != null) {
      productParams.setOfferToken(offerToken)
    }
    val flow = BillingFlowParams.newBuilder()
      .setProductDetailsParamsList(listOf(productParams.build()))
      .build()
    purchasePromise = promise
    val launch = billing.launchBillingFlow(activity, flow)
    if (launch.responseCode != BillingClient.BillingResponseCode.OK) {
      purchasePromise = null
      promise.reject("BILLING_${launch.responseCode}", launch.debugMessage ?: "No se pudo abrir Google Play")
    }
  }

  private fun foregroundActivity(): Activity? = reactContext.currentActivity

  private fun withClient(promise: Promise, block: (BillingClient) -> Unit) {
    withClient(
      onError = { code, message -> promise.reject(code, message) },
      block = block,
    )
  }

  private fun withClient(onError: (String, String) -> Unit, block: (BillingClient) -> Unit) {
    if (client.isReady) {
      block(client)
      return
    }
    readyQueue.add(Waiter(block, onError))
    if (connecting) {
      return
    }
    connecting = true
    client.startConnection(object : BillingClientStateListener {
      override fun onBillingSetupFinished(result: BillingResult) {
        connecting = false
        val queued = ArrayList(readyQueue)
        readyQueue.clear()
        if (result.responseCode != BillingClient.BillingResponseCode.OK) {
          val message = result.debugMessage ?: "Google Play Billing no está listo"
          queued.forEach { it.onError("BILLING_${result.responseCode}", message) }
          return
        }
        queued.forEach { it.run(client) }
      }

      override fun onBillingServiceDisconnected() {
        connecting = false
      }
    })
  }

  private fun queryDetails(
    billing: BillingClient,
    type: String,
    ids: List<String>,
    done: (List<ProductDetails>, String?) -> Unit,
  ) {
    if (ids.isEmpty()) {
      done(emptyList(), null)
      return
    }
    val products = ids.map { id ->
      QueryProductDetailsParams.Product.newBuilder()
        .setProductId(id)
        .setProductType(type)
        .build()
    }
    val params = QueryProductDetailsParams.newBuilder().setProductList(products).build()
    billing.queryProductDetailsAsync(params) { result, queryResult ->
      if (result.responseCode != BillingClient.BillingResponseCode.OK) {
        done(emptyList(), result.debugMessage ?: "No se pudieron leer los productos")
        return@queryProductDetailsAsync
      }
      done(queryResult.productDetailsList, null)
    }
  }

  private fun queryPurchases(
    billing: BillingClient,
    type: String,
    done: (List<Purchase>, String?) -> Unit,
  ) {
    val params = QueryPurchasesParams.newBuilder().setProductType(type).build()
    billing.queryPurchasesAsync(params) { result, purchases ->
      if (result.responseCode != BillingClient.BillingResponseCode.OK) {
        done(emptyList(), result.debugMessage ?: "No se pudieron leer las compras")
        return@queryPurchasesAsync
      }
      val active = (purchases ?: emptyList()).filter {
        it.purchaseState == Purchase.PurchaseState.PURCHASED && !it.isSuspended
      }
      done(active, null)
    }
  }

  private fun acknowledgeUnacked(billing: BillingClient, purchases: List<Purchase>) {
    purchases
      .filter { it.purchaseState == Purchase.PurchaseState.PURCHASED && !it.isAcknowledged }
      .forEach { purchase ->
        val params = AcknowledgePurchaseParams.newBuilder()
          .setPurchaseToken(purchase.purchaseToken)
          .build()
        billing.acknowledgePurchase(params) { }
      }
  }

  private fun emitPurchases(purchases: List<Purchase>) {
    if (!reactContext.hasActiveReactInstance()) {
      return
    }
    reactContext
      .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
      .emit("PasoBillingUpdated", toPurchaseArray(purchases))
  }

  private fun toProductArray(details: List<ProductDetails>): WritableArray {
    val result = Arguments.createArray()
    details.forEach { item ->
      val map = Arguments.createMap()
      map.putString("productId", item.productId)
      map.putString("title", item.title)
      map.putString("description", item.description)
      map.putString("price", formattedPrice(item))
      map.putString(
        "type",
        if (item.productType == BillingClient.ProductType.SUBS) "subs" else "inapp",
      )
      result.pushMap(map)
    }
    return result
  }

  private fun toPurchaseArray(purchases: List<Purchase>): WritableArray {
    val result = Arguments.createArray()
    purchases.forEach { purchase ->
      purchase.products.forEach { productId ->
        result.pushMap(purchaseMap(productId, purchase))
      }
    }
    return result
  }

  private fun purchaseMap(productId: String, purchase: Purchase): WritableMap {
    val map = Arguments.createMap()
    map.putString("productId", productId)
    map.putString("purchaseToken", purchase.purchaseToken)
    map.putBoolean("acknowledged", purchase.isAcknowledged)
    map.putBoolean("autoRenewing", purchase.isAutoRenewing)
    return map
  }

  private fun formattedPrice(details: ProductDetails): String {
    val oneTime =
      details.oneTimePurchaseOfferDetailsList?.firstOrNull()?.formattedPrice
        ?: details.oneTimePurchaseOfferDetails?.formattedPrice
    if (!oneTime.isNullOrBlank()) {
      return oneTime
    }
    val phases = details.subscriptionOfferDetails
      ?.firstOrNull()
      ?.pricingPhases
      ?.pricingPhaseList
      .orEmpty()
    return phases.lastOrNull()?.formattedPrice.orEmpty()
  }

  private fun readableIds(array: ReadableArray): List<String> {
    val ids = ArrayList<String>()
    for (index in 0 until array.size()) {
      val value = array.getString(index)
      if (!value.isNullOrBlank()) {
        ids.add(value)
      }
    }
    return ids
  }

  private fun runOnMain(block: () -> Unit) {
    if (Looper.myLooper() == Looper.getMainLooper()) {
      block()
    } else {
      main.post(block)
    }
  }
}
