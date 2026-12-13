import "./Modal.css";
import { useLanguage } from "../../language";
import React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
export default function Modal({ title, subtitle, close, children }) {
  const { t } = useLanguage();
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className="modal"
          aria-describedby={undefined}
        >
          <div className="line modal-title">
            <div className="modal-heading">
              <Dialog.Title>{title}</Dialog.Title>
              {subtitle && <p>{subtitle}</p>}
            </div>
            <Dialog.Close aria-label={t("close")}>
              <X />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
