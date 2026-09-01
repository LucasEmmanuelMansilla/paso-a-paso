# Números de línea para desofuscar crashes y ANR en Play Console.
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
-keepattributes *Annotation*
-keepattributes InnerClasses,EnclosingMethod,Signature
-keepattributes RuntimeVisibleAnnotations,RuntimeVisibleParameterAnnotations

# Código nativo de la app: overlay, accesibilidad, receivers y módulos RN.
-keep class com.saludapp.** { *; }

# React Native bridge / TurboModules / JNI.
-keep class * implements com.facebook.react.bridge.JavaScriptModule { *; }
-keep class * implements com.facebook.react.bridge.NativeModule { *; }
-keep class * extends com.facebook.react.bridge.ReactContextBaseJavaModule { *; }
-keepclassmembers class * {
    @com.facebook.react.bridge.ReactMethod *;
}
-keepclassmembers,includedescriptorclasses class * {
    native <methods>;
}
-keepclassmembers class * {
    @com.facebook.react.uimanager.annotations.ReactProp <methods>;
    @com.facebook.react.uimanager.annotations.ReactPropGroup <methods>;
}
-keep class com.facebook.react.** { *; }
-keep class com.facebook.hermes.** { *; }
-keep class com.facebook.jni.** { *; }
-dontwarn com.facebook.react.**

# Reanimated / Worklets / Gesture Handler.
-keep class com.swmansion.reanimated.** { *; }
-keep class com.swmansion.worklets.** { *; }
-keep class com.swmansion.gesturehandler.** { *; }

# Google Play Billing
-keep class com.android.vending.billing.** { *; }
-keep class com.android.billingclient.** { *; }
-dontwarn com.android.billingclient.**

# MMKV
-keep class com.tencent.mmkv.** { *; }

# Notifee instancia receivers/servicios por nombre de clase.
-keep class app.notifee.** { *; }
-keep class io.invertase.notifee.** { *; }

# WorkManager + Room. R8 full mode rompe el lookup de WorkDatabase_Impl
# (crash al arrancar: Failed to create an instance of class
# androidx.work.impl.WorkDatabase.canonicalName). Notifee arranca
# WorkManager desde androidx.startup.InitializationProvider.
-keep class androidx.startup.** { *; }
-keep class androidx.work.** { *; }
-keep class androidx.room.** { *; }
-keep class * extends androidx.room.RoomDatabase
-keep class * extends androidx.work.Worker
-keep class * extends androidx.work.ListenableWorker
-keep class * extends androidx.work.InputMerger
-dontwarn androidx.work.**
-dontwarn androidx.room.**
