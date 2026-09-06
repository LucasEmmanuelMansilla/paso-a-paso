import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  Dimensions,
  Keyboard,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  type KeyboardEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type AnchorView = ComponentRef<typeof View>;

type KeyboardScrollApi = {
  ensureVisible: (anchor: AnchorView | null) => void;
};

const KeyboardScrollContext = createContext<KeyboardScrollApi | null>(null);
const VISIBLE_GAP = 40;

export function useKeyboardScroll() {
  return useContext(KeyboardScrollContext);
}

export function KeyboardScrollView({
  children,
  contentContainerStyle,
}: {
  children: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollY = useRef(0);
  const keyboardHeightRef = useRef(0);
  const keyboardTopRef = useRef(Number.POSITIVE_INFINITY);
  const focusedAnchor = useRef<AnchorView | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);

  const ensureVisible = useCallback((anchor: AnchorView | null) => {
    focusedAnchor.current = anchor;
    const scroll = scrollRef.current;
    if (!anchor || !scroll) {
      return;
    }

    const attempt = (remaining: number) => {
      scroll.measureInWindow((_sx, scrollTop, _sw, scrollHeight) => {
        if (scrollHeight <= 0 && remaining > 0) {
          setTimeout(() => attempt(remaining - 1), 50);
          return;
        }
        anchor.measureInWindow((_x, y, _w, height) => {
          if (height <= 0 && remaining > 0) {
            setTimeout(() => attempt(remaining - 1), 50);
            return;
          }
          const visibleBottom =
            Math.min(scrollTop + scrollHeight, keyboardTopRef.current) - VISIBLE_GAP;
          const overflow = y + height - visibleBottom;
          if (overflow > 1) {
            const nextY = Math.max(0, scrollY.current + overflow);
            scrollY.current = nextY;
            scroll.scrollTo({ y: nextY, animated: true });
          }
        });
      });
    };

    requestAnimationFrame(() => attempt(12));
  }, []);

  useEffect(() => {
    const applyKeyboard = (event: KeyboardEvent) => {
      const { height, screenY } = event.endCoordinates;
      if (height <= 0) {
        keyboardHeightRef.current = 0;
        keyboardTopRef.current = Number.POSITIVE_INFINITY;
        setKeyboardInset(0);
        return;
      }
      const windowTop = Dimensions.get('window').height - height;
      keyboardHeightRef.current = height;
      keyboardTopRef.current = screenY > 0 ? Math.min(screenY, windowTop) : windowTop;
      setKeyboardInset(height);
      ensureVisible(focusedAnchor.current);
    };
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, applyKeyboard);
    const change = Keyboard.addListener('keyboardDidChangeFrame', applyKeyboard);
    const hide = Keyboard.addListener(hideEvent, () => {
      keyboardHeightRef.current = 0;
      keyboardTopRef.current = Number.POSITIVE_INFINITY;
      setKeyboardInset(0);
    });
    return () => {
      show.remove();
      change.remove();
      hide.remove();
    };
  }, [ensureVisible]);

  const flattened = StyleSheet.flatten(contentContainerStyle);
  const baseBottom =
    flattened && typeof flattened.paddingBottom === 'number' ? flattened.paddingBottom : 0;

  return (
    <KeyboardScrollContext.Provider value={{ ensureVisible }}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[
          contentContainerStyle,
          { paddingBottom: baseBottom + keyboardInset + (keyboardInset > 0 ? VISIBLE_GAP : 0) },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        onLayout={() => {
          if (keyboardHeightRef.current > 0) {
            ensureVisible(focusedAnchor.current);
          }
        }}
        onScroll={(event: NativeSyntheticEvent<NativeScrollEvent>) => {
          scrollY.current = event.nativeEvent.contentOffset.y;
        }}
        onContentSizeChange={() => {
          if (keyboardHeightRef.current > 0) {
            ensureVisible(focusedAnchor.current);
          }
        }}
        scrollEventThrottle={16}>
        {children}
      </ScrollView>
    </KeyboardScrollContext.Provider>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
  },
});
