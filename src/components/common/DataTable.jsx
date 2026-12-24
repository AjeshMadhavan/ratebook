import React from "react";
import { flexRender, getCoreRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import "./DataTable.css";

export default function DataTable({
  columns,
  data,
  initialSorting = [],
  getRowId,
  onRowClick,
  ariaLabel,
  ariaBusy = false,
  loadingContent,
}) {
  const table = useReactTable({
    data,
    columns,
    initialState: { sorting: initialSorting },
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    enableSortingRemoval: false,
  });

  return (
    <table
      className="common-data-table"
      aria-busy={ariaBusy}
      aria-label={ariaLabel}
    >
      <thead>
        {table.getHeaderGroups().map((group) => (
          <tr key={group.id}>
            {group.headers.map((header) => {
              const direction = header.column.getIsSorted();
              return (
                <th
                  key={header.id}
                  colSpan={header.colSpan}
                  className={header.column.columnDef.meta?.className}
                  aria-sort={direction === "asc" ? "ascending" : direction === "desc" ? "descending" : "none"}
                >
                  {header.isPlaceholder ? null : header.column.getCanSort() ? (
                    <button
                      type="button"
                      className="common-data-table-sort"
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {direction === "asc" ? (
                        <ArrowUp aria-hidden="true" />
                      ) : direction === "desc" ? (
                        <ArrowDown aria-hidden="true" />
                      ) : (
                        <ArrowUpDown aria-hidden="true" />
                      )}
                    </button>
                  ) : (
                    flexRender(header.column.columnDef.header, header.getContext())
                  )}
                </th>
              );
            })}
          </tr>
        ))}
      </thead>
      <tbody>
        {ariaBusy && loadingContent
          ? loadingContent
          : table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                data-clickable={Boolean(onRowClick)}
                onClick={onRowClick ? () => onRowClick(row.original) : undefined}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={cell.column.columnDef.meta?.className}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
      </tbody>
    </table>
  );
}
