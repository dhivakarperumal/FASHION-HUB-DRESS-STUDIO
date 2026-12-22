import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";

function getTextContent(children) {
  return React.Children.toArray(children).map((child) => {
    if (typeof child === "string" || typeof child === "number") return String(child);
    if (React.isValidElement(child)) return getTextContent(child.props.children);
    return "";
  }).join("");
}

function parseOptions(children) {
  return React.Children.toArray(children).flatMap((child, index) => {
    if (!React.isValidElement(child)) return [];
    if (child.type === React.Fragment) return parseOptions(child.props.children);
    if (child.type === "optgroup") return parseOptions(child.props.children);
    if (child.type !== "option") return [];

    const label = getTextContent(child.props.children).trim();
    return [{
      key: child.key ?? `${child.props.value ?? label}-${index}`,
      value: String(child.props.value ?? label),
      label,
      disabled: Boolean(child.props.disabled),
    }];
  });
}

const CustomSelect = ({
  children,
  className = "",
  options: providedOptions,
  value,
  defaultValue,
  onChange,
  onBlur,
  onFocus,
  onKeyDown,
  name,
  id,
  disabled = false,
  required = false,
  showFocusRing = true,
  autoComplete,
  placeholder,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...buttonProps
}) => {
  const generatedId = useId();
  const selectId = id || `custom-select-${generatedId}`;
  const options = providedOptions
    ? providedOptions.map((option, index) => ({
        key: `${option.value}-${index}`,
        value: String(option.value ?? ""),
        label: option.label ?? String(option.value ?? ""),
        disabled: Boolean(option.disabled),
      }))
    : parseOptions(children);
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(
    defaultValue === undefined ? undefined : String(defaultValue),
  );
  const selectedValue = isControlled
    ? String(value ?? "")
    : uncontrolledValue ?? options[0]?.value ?? "";
  const selectedIndex = options.findIndex((option) => option.value === selectedValue);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;
  const enabledIndexes = options.flatMap((option, index) => option.disabled ? [] : [index]);
  const firstOptionIndex = enabledIndexes[0] ?? -1;
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [opensAbove, setOpensAbove] = useState(false);
  const [menuMaxHeight, setMenuMaxHeight] = useState(320);
  const [menuPosition, setMenuPosition] = useState(null);
  const containerRef = useRef(null);
  const listboxRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target) &&
          !listboxRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const closeOnScroll = (event) => {
      if (!listboxRef.current?.contains(event.target)) setIsOpen(false);
    };
    const closeOnResize = () => setIsOpen(false);
    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("scroll", closeOnScroll, true);
    window.addEventListener("resize", closeOnResize);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("scroll", closeOnScroll, true);
      window.removeEventListener("resize", closeOnResize);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      document.getElementById(`${selectId}-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex, isOpen, selectId]);

  const openMenu = (initialActiveIndex) => {
    if (disabled) return;
    const triggerBounds = triggerRef.current?.getBoundingClientRect();
    if (triggerBounds) {
      const desiredHeight = Math.min(320, options.length * 40 + 12);
      const spaceAbove = triggerBounds.top - 12;
      const spaceBelow = window.innerHeight - triggerBounds.bottom - 12;
      const shouldOpenAbove = spaceBelow < desiredHeight;
      const availableSpace = shouldOpenAbove ? spaceAbove : spaceBelow;
      const maxHeight = Math.max(80, Math.min(desiredHeight, availableSpace - 8));
      setOpensAbove(shouldOpenAbove);
      setMenuMaxHeight(maxHeight);
      setMenuPosition({
        left: triggerBounds.left,
        width: triggerBounds.width,
        top: triggerBounds.bottom + 4,
        bottom: window.innerHeight - triggerBounds.top + 4,
      });
    }
    setActiveIndex(initialActiveIndex ?? (selectedIndex >= 0 ? selectedIndex : firstOptionIndex));
    setIsOpen(true);
  };

  const selectOption = (option) => {
    if (option.disabled) return;
    if (!isControlled) setUncontrolledValue(option.value);
    onChange?.({
      target: { value: option.value, name, id: selectId },
      currentTarget: { value: option.value, name, id: selectId },
    });
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      setIsOpen(false);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!isOpen) {
        const selectedPosition = enabledIndexes.indexOf(selectedIndex);
        const nextPosition = selectedPosition < 0
          ? (direction > 0 ? 0 : enabledIndexes.length - 1)
          : Math.max(0, Math.min(enabledIndexes.length - 1, selectedPosition + direction));
        openMenu(enabledIndexes[nextPosition] ?? -1);
      } else {
        const activePosition = enabledIndexes.indexOf(activeIndex);
        const nextPosition = Math.max(0, Math.min(enabledIndexes.length - 1, activePosition + direction));
        setActiveIndex(enabledIndexes[nextPosition] ?? -1);
      }
    } else if ((event.key === "Enter" || event.key === " ") && isOpen && activeIndex >= 0) {
      event.preventDefault();
      selectOption(options[activeIndex]);
    } else if ((event.key === "Enter" || event.key === " ") && !isOpen) {
      event.preventDefault();
      openMenu();
    } else if (isOpen && event.key === "Home") {
      event.preventDefault();
      setActiveIndex(firstOptionIndex);
    } else if (isOpen && event.key === "End") {
      event.preventDefault();
      setActiveIndex(enabledIndexes[enabledIndexes.length - 1] ?? -1);
    }
    onKeyDown?.(event);
  };

  const handleBlur = (event) => {
    if (!containerRef.current?.contains(event.relatedTarget) &&
        !listboxRef.current?.contains(event.relatedTarget)) {
      setIsOpen(false);
    }
    onBlur?.(event);
  };
  const hasCustomClassName = Boolean(className.trim());
  const focusRingClasses = showFocusRing
    ? "focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
    : "";
  const triggerClassName = hasCustomClassName
    ? `relative flex items-center gap-3 text-left outline-none transition ${focusRingClasses} ${className}`
    : `relative mt-1.5 flex min-h-11 w-full items-center gap-3 rounded-xl border border-[var(--brand-border)] bg-white px-3.5 pr-10 text-left text-sm text-[var(--brand-text)] outline-none transition ${focusRingClasses}`;
  const wrapperSizingClasses = className.split(/\s+/).filter((token) =>
    token.startsWith("w-") ||
    token.startsWith("min-w-") ||
    token.startsWith("max-w-") ||
    token === "flex-1" ||
    token === "shrink-0"
  ).join(" ");
  const triggerSizingClass = className.split(/\s+/).includes("flex-1") ? "w-full" : "";

  return (
    <>
      <div ref={containerRef} className={`relative ${wrapperSizingClasses} ${isOpen ? "z-50" : ""}`}>
        <button
          {...buttonProps}
          ref={triggerRef}
          id={selectId}
          type="button"
          role="combobox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={`${selectId}-listbox`}
          aria-activedescendant={isOpen && activeIndex >= 0 ? `${selectId}-option-${activeIndex}` : undefined}
          aria-required={required}
          disabled={disabled}
          onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
          onBlur={handleBlur}
          onFocus={onFocus}
          onKeyDown={handleKeyDown}
          className={`${triggerClassName} ${triggerSizingClass} cursor-pointer ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
          style={{
            ...buttonProps.style,
            ...(isOpen && showFocusRing ? {
              borderColor: "var(--brand-primary)",
              boxShadow: "0 0 0 4px rgba(var(--brand-primary-rgb), 0.1)",
            } : {}),
          }}
        >
          <span className={`min-w-0 flex-1 truncate pr-6 ${selectedValue === "" || !selectedOption ? "text-[var(--brand-muted)]" : ""}`}>
            {selectedOption?.label || placeholder || ""}
          </span>
          <ChevronDown
            size={17}
            aria-hidden="true"
            className={`absolute right-3 top-1/2 -translate-y-1/2 text-[var(--brand-primary)] transition-transform ${isOpen ? "rotate-180" : ""}`}
          />
        </button>
        {isOpen && menuPosition && typeof document !== "undefined" && createPortal(
          <div
            ref={listboxRef}
            id={`${selectId}-listbox`}
            role="listbox"
            aria-labelledby={ariaLabelledBy || selectId}
            style={{
              position: "fixed",
              left: menuPosition.left,
              width: menuPosition.width,
              top: opensAbove ? undefined : menuPosition.top,
              bottom: opensAbove ? menuPosition.bottom : undefined,
              maxHeight: menuMaxHeight,
              zIndex: 10000,
            }}
            className="overflow-y-auto rounded-xl border border-[var(--brand-primary)]/20 bg-white p-1.5 shadow-[0_12px_30px_rgba(74,15,53,0.18)] ring-1 ring-[var(--brand-primary)]/10"
          >
            {options.map((option, index) => {
              const selected = option.value === selectedValue;
              const active = index === activeIndex;
              return (
                <div
                  key={option.key}
                  id={`${selectId}-option-${index}`}
                  role="option"
                  aria-selected={selected}
                  aria-disabled={option.disabled || undefined}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => !option.disabled && setActiveIndex(index)}
                  onClick={(event) => {
                    event.preventDefault();
                    selectOption(option);
                  }}
                  className={`flex min-h-10 items-center rounded-lg px-3 text-sm transition-colors ${
                    option.disabled
                      ? "cursor-not-allowed text-[var(--brand-muted)] opacity-60"
                      : selected || active
                        ? "bg-[var(--brand-primary-dark)] font-semibold text-white"
                        : "cursor-pointer text-[var(--brand-text)] hover:bg-[var(--brand-primary-dark)] hover:text-white"
                  }`}
                >
                  {option.label}
                </div>
              );
            })}
          </div>,
          document.body,
        )}
      </div>
      <select
        id={`${selectId}-native`}
        name={name}
        value={selectedValue}
        autoComplete={autoComplete}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        className="sr-only"
        onChange={() => {}}
        onInvalid={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
          openMenu();
        }}
      >
        {!options.some((option) => option.value === "") && <option value="" />}
        {options.map((option) => (
          <option key={option.key} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
      </select>
    </>
  );
};

export default CustomSelect;
