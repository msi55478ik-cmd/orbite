import { Toaster } from "sonner";

export function AppToaster() {
  return (
    <Toaster
      position="bottom-center"
      offset={88}
      gap={8}
      closeButton
      toastOptions={{
        duration: 4200,
        classNames: {
          toast: "outlaw-toast",
          title: "outlaw-toast-title",
          closeButton: "outlaw-toast-close",
        },
      }}
    />
  );
}
