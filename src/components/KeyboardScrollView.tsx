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
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

type KeyboardScrollApi = {
  ensureVisible: (anchor: ComponentRef<typeof View> | null) => void;
};

const KeyboardScrollContext = createContext<KeyboardScrollApi | null>(null);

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
  const focusedAnchor = useRef<ComponentRef<typeof View> | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);

  const ensureVisible = useCallback((anchor: ComponentRef<typeof View> | null) => {
    focusedAnchor.current = anchor;
    if (!anchor) {
      return;
    }

    const attempt = (remaining: number) => {
      const keyboardHeight = keyboardHeightRef.current;
      if (keyboardHeight <= 0) {
        if (remaining > 0) {
          setTimeout(() => attempt(remaining - 1), 50);
        }
        return;
      }

      anchor.measureInWindow((_x, y, _w, height) => {
        if (y === 0 && height === 0 && remaining > 0) {
          setTimeout(() => attempt(remaining - 1), 50);
          return;
        }
        const overflow = y + height + 24 - (Dimensions.get('window').height - keyboardHeight);
        if (overflow > 0) {
          scrollRef.current?.scrollTo({
            y: Math.max(0, scrollY.current + overflow),
            animated: true,
          });
        }
      });
    };

    requestAnimationFrame(() => attempt(10));
  }, []);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvent, event => {
      const height = event.endCoordinates.height;
      keyboardHeightRef.current = height;
      setKeyboardInset(height);
    });
    const hide = Keyboard.addListener(hideEvent, () => {
      keyboardHeightRef.current = 0;
      setKeyboardInset(0);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const flattened = StyleSheet.flatten(contentContainerStyle);
  const baseBottom =
    flattened && typeof flattened.paddingBottom === 'number' ? flattened.paddingBottom : 0;

  return (
    <KeyboardScrollContext.Provider value={{ ensureVisible }}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[contentContainerStyle, { paddingBottom: baseBottom + keyboardInset }]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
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
