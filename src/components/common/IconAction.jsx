import React from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import "./IconAction.css";
export default function IconAction({ label, onClick, children }) {
  return (
    <Tooltip.Provider delayDuration={250}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <button
            aria-label={label}
            onClick={onClick}
          >
            {children}
            <span className="touch-label">{label}</span>
          </button>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content
            className="action-tip"
            sideOffset={5}
          >
            {label}
            <Tooltip.Arrow />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
