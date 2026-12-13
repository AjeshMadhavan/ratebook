import "./Dropdown.css";
import React from "react";
import * as Select from "@radix-ui/react-select";
import { ChevronDown, Check } from "lucide-react";

export default function Dropdown({
  label,
  all,
  placeholder,
  options,
  value,
  onChange,
  format = (v) => v,
  invalid,
  description,
  id,
}) {
  const choices = all ? ["", ...options] : options;
  return (
    <Select.Root
      value={value ? "item:" + value : all ? "all" : ""}
      onValueChange={(v) => onChange(v === "all" ? "" : v.slice(5))}
    >
      <Select.Trigger
        id={id}
        type="button"
        className="filter-trigger"
        aria-label={label}
        aria-invalid={invalid || undefined}
        aria-describedby={description}
      >
        <Select.Value placeholder={placeholder} />
        <Select.Icon asChild>
          <ChevronDown />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          className="filter-menu"
          position="popper"
          sideOffset={4}
          collisionPadding={8}
        >
          <Select.ScrollUpButton className="scroll-up">
            <ChevronDown />
          </Select.ScrollUpButton>
          <Select.Viewport>
            {choices.map((option) => (
              <Select.Item
                key={option}
                value={option ? "item:" + option : "all"}
                className="filter-option"
              >
                <Select.ItemText>{option ? format(option) : all}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
          <Select.ScrollDownButton className="scroll-down">
            <ChevronDown />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
