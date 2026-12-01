import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { Text } from "react-native";
import Animated, { FadeInUp, FadeOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { fonts, makeStyles, radius, spacing } from "@/src/theme";

type Kind = "success" | "error" | "info";
const ToastCtx = createContext<(msg: string, kind?: Kind) => void>(() => {});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ msg: string; kind: Kind } | null>(null);
  const timer = useRef<any>(null);
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const show = useCallback((msg: string, kind: Kind = "success") => {
    setToast({ msg, kind });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {toast && (
        <Animated.View
          entering={FadeInUp.springify().damping(14)}
          exiting={FadeOutUp}
          pointerEvents="none"
          style={[styles.toast, toast.kind === "error" && styles.error, { top: insets.top + spacing.sm }]}
          testID="toast-message"
        >
          <Text style={styles.text}>{toast.msg}</Text>
        </Animated.View>
      )}
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

const useStyles = makeStyles((c) => ({
  toast: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: c.surfaceInverse,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: c.borderStrong,
    boxShadow: `0 10px 24px ${c.shadow}`,
  },
  error: { backgroundColor: c.error },
  text: { color: c.onSurfaceInverse, fontFamily: fonts.text, fontSize: 13 },
}));
