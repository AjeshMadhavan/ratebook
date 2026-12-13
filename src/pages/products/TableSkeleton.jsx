import React from "react";
import "./TableSkeleton.css";
export default function TableSkeleton() {
  return Array.from({ length: 5 }, (_, row) => (
    <tr
      key={row}
      className="skeleton"
      aria-hidden="true"
    >
      <td>
        <div>
          <i />
          <span />
        </div>
      </td>
      <td>
        <span />
      </td>
      <td>
        <span />
      </td>
      <td>
        <span />
      </td>
      <td />
    </tr>
  ));
}
