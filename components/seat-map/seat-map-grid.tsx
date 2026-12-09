import type { ReactNode } from 'react'
import { SeatMapLegend } from '@/components/seat-map/seat-map-legend'
import { SeatMapTile } from '@/components/seat-map/seat-map-tile'
import {
  GRID_COLS,
  MAX_GRID_COLS,
  MAX_GRID_ROWS,
  getZoneColCount,
  getZoneRowCount,
  type SeatMapUnit,
  type SeatMapZone,
} from '@/lib/seat-map/grid'
import { cn } from '@/lib/utils'

/**
 * Shared snap-grid seat map renderer (STORY-07, TSK-07.4, FR-3.1, D-062).
 *
 * Renders a unified 6-column snap-grid layout up to 576 px (max-w-xl) with the legend
 * above the zones. Each zone renders its name heading and a 6-column grid of cells (min 48x48 px).
 *
 * Designed to be rendered in both Server and Client Components (no 'use client').
 * Callers customize unit display via `renderUnit` (e.g. wrapping with click/focus handlers)
 * and empty cell display via `renderEmptyCell` (e.g. builder placement buttons).
 * The Host's builder (TSK-07.6) also passes `renderZoneActions`, for each zone's own
 * controls beside its heading, and `extraRows`, so there is always an empty row to
 * place a unit in. Each zone heading takes focus programmatically (`tabIndex={-1}`),
 * so a caller can move focus to a zone after a change.
 */
export function SeatMapGrid({
  zones,
  renderUnit,
  renderEmptyCell,
  renderZoneActions,
  extraRows = 0,
  extraCols = 0,
  minCols = GRID_COLS,
  className,
}: {
  zones: SeatMapZone[]
  renderUnit?: (unit: SeatMapUnit) => ReactNode
  renderEmptyCell?: (cell: { zoneId: string; row: number; col: number }) => ReactNode
  renderZoneActions?: (zone: SeatMapZone) => ReactNode
  extraRows?: number
  extraCols?: number
  minCols?: number
  className?: string
}): ReactNode {
  const spareRows = Number.isInteger(extraRows) && extraRows > 0 ? extraRows : 0
  const spareCols = Number.isInteger(extraCols) && extraCols > 0 ? extraCols : 0
  const maxZoneCols = zones.reduce(
    (acc, z) =>
      Math.max(
        acc,
        Math.min(MAX_GRID_COLS, getZoneColCount(z.units, minCols) + spareCols),
      ),
    Math.min(MAX_GRID_COLS, Math.max(GRID_COLS, minCols) + spareCols),
  )
  return (
    <div
      className={cn(
        'w-full space-y-6',
        maxZoneCols <= GRID_COLS ? 'max-w-xl' : 'max-w-full',
        className,
      )}
    >
      <SeatMapLegend />

      {zones.length === 0 ? (
        <p className="text-sm text-muted-foreground">No zones in this seat map.</p>
      ) : (
        zones.map((zone) => {
          const rowCount = Math.min(
            MAX_GRID_ROWS,
            getZoneRowCount(zone.units) + spareRows,
          )
          const colCount = Math.min(
            MAX_GRID_COLS,
            getZoneColCount(zone.units, minCols) + spareCols,
          )
          const unitsByStart = new Map<string, SeatMapUnit>()
          const coveredCells = new Set<string>()

          for (const unit of zone.units) {
            if (
              unit.row < 0 ||
              unit.row >= MAX_GRID_ROWS ||
              unit.col < 0 ||
              unit.col >= MAX_GRID_COLS ||
              !Number.isFinite(unit.row) ||
              !Number.isFinite(unit.col)
            ) {
              continue
            }
            const span = Math.max(1, Math.min(unit.colSpan || 1, colCount - unit.col))

            // Defensive collision guard: skip if any cell in the span is already covered
            let collides = false
            for (let c = unit.col; c < unit.col + span; c++) {
              if (coveredCells.has(`${unit.row},${c}`)) {
                collides = true
                break
              }
            }
            if (collides) {
              continue
            }

            unitsByStart.set(`${unit.row},${unit.col}`, unit)
            for (let c = unit.col; c < unit.col + span; c++) {
              coveredCells.add(`${unit.row},${c}`)
            }
          }

          const gridCells: ReactNode[] = []

          for (let r = 0; r < rowCount; r++) {
            for (let c = 0; c < colCount; c++) {
              const cellKey = `${r},${c}`

              if (unitsByStart.has(cellKey)) {
                const unit = unitsByStart.get(cellKey)!
                const span = Math.max(1, Math.min(unit.colSpan || 1, colCount - unit.col))

                gridCells.push(
                  <div
                    key={unit.id}
                    style={{
                      gridColumn: `${unit.col + 1} / span ${span}`,
                      gridRow: `${unit.row + 1}`,
                    }}
                    className="flex min-h-12 min-w-[48px] items-stretch"
                  >
                    {renderUnit ? renderUnit(unit) : <SeatMapTile unit={unit} />}
                  </div>,
                )
              } else if (coveredCells.has(cellKey)) {
                // Cell occupied by a multi-column unit originating earlier in the row
                continue
              } else {
                // Empty cell
                const emptyContent = renderEmptyCell
                  ? renderEmptyCell({ zoneId: zone.id, row: r, col: c })
                  : null

                gridCells.push(
                  <div
                    key={`empty-${zone.id}-${r}-${c}`}
                    style={{
                      gridColumn: `${c + 1} / span 1`,
                      gridRow: `${r + 1}`,
                    }}
                    className="flex min-h-12 min-w-[48px] items-stretch"
                    aria-hidden={emptyContent ? undefined : true}
                  >
                    {emptyContent}
                  </div>,
                )
              }
            }
          }

          return (
            <section
              key={zone.id}
              aria-labelledby={`zone-heading-${zone.id}`}
              className="space-y-2.5 sm:rounded-2xl sm:border sm:border-border/75 sm:bg-surface-subtle/50 sm:p-4"
            >
              {renderZoneActions ? (
                <div className="flex flex-wrap items-center gap-2">
                  <h3
                    id={`zone-heading-${zone.id}`}
                    tabIndex={-1}
                    className="mr-auto font-heading text-lg font-semibold tracking-tight wrap-anywhere text-foreground"
                  >
                    {zone.name}
                  </h3>
                  {renderZoneActions(zone)}
                </div>
              ) : (
                <h3
                  id={`zone-heading-${zone.id}`}
                  tabIndex={-1}
                  className="min-w-0 font-heading text-lg font-semibold tracking-tight wrap-anywhere text-foreground"
                >
                  {zone.name}
                </h3>
              )}
              <div className="w-full overflow-x-auto pb-1">
                <div
                  className="grid gap-1 sm:gap-1.5"
                  style={{
                    gridTemplateColumns:
                      colCount > GRID_COLS
                        ? `repeat(${colCount}, minmax(56px, 1fr))`
                        : 'repeat(6, minmax(48px, 1fr))',
                    minWidth: colCount > GRID_COLS ? `${colCount * 62}px` : undefined,
                  }}
                  role="region"
                  aria-label={`${zone.name} seat grid`}
                >
                  {gridCells}
                </div>
              </div>
            </section>
          )
        })
      )}
    </div>
  )
}
