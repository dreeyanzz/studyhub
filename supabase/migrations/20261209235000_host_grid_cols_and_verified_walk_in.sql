-- Host seat map horizontal extension migration (STORY-17: H2)
-- Widen public.units grid_col from 0..5 (6 cols) to 0..11 (12 cols) and
-- col_bounds to grid_col + col_span <= 12 so Hosts can extend seat maps horizontally.

alter table public.units
  drop constraint if exists units_grid_col_check,
  drop constraint if exists col_bounds;

alter table public.units
  add constraint units_grid_col_check
    check (grid_col >= 0 and grid_col <= 11),
  add constraint col_bounds
    check (grid_col + col_span <= 12);
