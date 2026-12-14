import React from "react";

/**
 * Reusable select wrapper that forwards standard select attributes and option children.
 */
const CustomSelect = ({ children, className = "", ...props }) => (
  <select className={className} {...props}>
    {children}
  </select>
);

export default CustomSelect;
