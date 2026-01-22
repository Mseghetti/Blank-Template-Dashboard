-- KPI Automation: Auto-update KPIs from daily entries and job completions

-- ============================================================================
-- FUNCTION: Calculate and store daily KPIs from daily_entries
-- ============================================================================

CREATE OR REPLACE FUNCTION calculate_daily_kpi_from_entry()
RETURNS TRIGGER AS $$
DECLARE
  v_total_revenue DECIMAL(12,2);
  v_total_costs DECIMAL(12,2);
  v_total_hours DECIMAL(8,2);
  v_jobs_completed INTEGER;
  v_labor_cost DECIMAL(10,2);
  v_fuel_cost DECIMAL(10,2);
  v_disposal_cost DECIMAL(10,2);
BEGIN
  -- Aggregate all entries for this org and date
  SELECT 
    COALESCE(SUM(total_revenue), 0),
    COALESCE(SUM(fuel_cost + disposal_fees), 0),
    COALESCE(SUM(driver_hours + helper_hours), 0),
    COALESCE(SUM(total_jobs), 0),
    0, -- Labor cost calculated separately if needed
    COALESCE(SUM(fuel_cost), 0),
    COALESCE(SUM(disposal_fees), 0)
  INTO 
    v_total_revenue,
    v_total_costs,
    v_total_hours,
    v_jobs_completed,
    v_labor_cost,
    v_fuel_cost,
    v_disposal_cost
  FROM daily_entries
  WHERE organization_id = NEW.organization_id
    AND entry_date = NEW.entry_date
    AND is_submitted = true;

  -- Upsert into kpi_aggregations
  INSERT INTO kpi_aggregations (
    organization_id,
    metric_date,
    period_type,
    total_revenue,
    total_costs,
    gross_profit,
    net_profit,
    jobs_completed,
    labor_cost_percentage,
    fuel_cost_per_mile,
    cost_per_job,
    revenue_per_truck,
    created_at
  ) VALUES (
    NEW.organization_id,
    NEW.entry_date,
    'daily',
    v_total_revenue,
    v_total_costs,
    v_total_revenue - v_total_costs,
    v_total_revenue - v_total_costs,
    v_jobs_completed,
    CASE WHEN v_total_revenue > 0 THEN (v_labor_cost / v_total_revenue) * 100 ELSE 0 END,
    CASE WHEN v_total_hours > 0 THEN v_fuel_cost / (v_total_hours * 30) ELSE 0 END, -- Estimate 30 miles/hr
    CASE WHEN v_jobs_completed > 0 THEN v_total_costs / v_jobs_completed ELSE 0 END,
    v_total_revenue, -- Per truck since this is from daily entry
    NOW()
  )
  ON CONFLICT (organization_id, metric_date, period_type, truck_id) 
  DO UPDATE SET
    total_revenue = EXCLUDED.total_revenue,
    total_costs = EXCLUDED.total_costs,
    gross_profit = EXCLUDED.gross_profit,
    net_profit = EXCLUDED.net_profit,
    jobs_completed = EXCLUDED.jobs_completed,
    labor_cost_percentage = EXCLUDED.labor_cost_percentage,
    fuel_cost_per_mile = EXCLUDED.fuel_cost_per_mile,
    cost_per_job = EXCLUDED.cost_per_job,
    revenue_per_truck = EXCLUDED.revenue_per_truck;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- FUNCTION: Calculate and store KPIs when a job is completed
-- ============================================================================

CREATE OR REPLACE FUNCTION calculate_kpi_from_job()
RETURNS TRIGGER AS $$
DECLARE
  v_job_date DATE;
  v_total_revenue DECIMAL(12,2);
  v_total_costs DECIMAL(12,2);
  v_jobs_completed INTEGER;
  v_jobs_scheduled INTEGER;
BEGIN
  -- Only trigger on job completion
  IF NEW.status = 'completed' AND (OLD.status IS NULL OR OLD.status != 'completed') THEN
    v_job_date := COALESCE(NEW.scheduled_date, CURRENT_DATE);
    
    -- Get aggregated job data for this org and date
    SELECT 
      COALESCE(SUM(actual_price), 0),
      COUNT(*) FILTER (WHERE status = 'completed'),
      COUNT(*)
    INTO 
      v_total_revenue,
      v_jobs_completed,
      v_jobs_scheduled
    FROM jobs
    WHERE organization_id = NEW.organization_id
      AND scheduled_date = v_job_date;

    -- Get costs for completed jobs
    SELECT COALESCE(SUM(amount), 0)
    INTO v_total_costs
    FROM job_costs
    WHERE organization_id = NEW.organization_id
      AND job_id IN (
        SELECT id FROM jobs 
        WHERE organization_id = NEW.organization_id 
          AND scheduled_date = v_job_date 
          AND status = 'completed'
      );

    -- Upsert into kpi_aggregations (with truck_id = NULL for job-based aggregation)
    INSERT INTO kpi_aggregations (
      organization_id,
      metric_date,
      period_type,
      total_revenue,
      total_costs,
      gross_profit,
      net_profit,
      jobs_completed,
      jobs_scheduled,
      on_time_completion_rate,
      cost_per_job,
      truck_id,
      created_at
    ) VALUES (
      NEW.organization_id,
      v_job_date,
      'daily',
      v_total_revenue,
      v_total_costs,
      v_total_revenue - v_total_costs,
      v_total_revenue - v_total_costs,
      v_jobs_completed,
      v_jobs_scheduled,
      CASE WHEN v_jobs_scheduled > 0 THEN (v_jobs_completed::DECIMAL / v_jobs_scheduled) * 100 ELSE 0 END,
      CASE WHEN v_jobs_completed > 0 THEN v_total_costs / v_jobs_completed ELSE 0 END,
      NEW.truck_id,
      NOW()
    )
    ON CONFLICT (organization_id, metric_date, period_type, truck_id) 
    DO UPDATE SET
      total_revenue = EXCLUDED.total_revenue,
      total_costs = EXCLUDED.total_costs,
      gross_profit = EXCLUDED.gross_profit,
      net_profit = EXCLUDED.net_profit,
      jobs_completed = EXCLUDED.jobs_completed,
      jobs_scheduled = EXCLUDED.jobs_scheduled,
      on_time_completion_rate = EXCLUDED.on_time_completion_rate,
      cost_per_job = EXCLUDED.cost_per_job;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- FUNCTION: Weekly/Monthly rollup aggregation
-- ============================================================================

CREATE OR REPLACE FUNCTION aggregate_kpi_rollups(p_organization_id UUID, p_date DATE)
RETURNS VOID AS $$
DECLARE
  v_week_start DATE;
  v_month_start DATE;
BEGIN
  -- Calculate week start (Monday)
  v_week_start := p_date - EXTRACT(DOW FROM p_date)::INTEGER + 1;
  IF EXTRACT(DOW FROM p_date) = 0 THEN
    v_week_start := p_date - 6;
  END IF;
  
  v_month_start := DATE_TRUNC('month', p_date)::DATE;

  -- Weekly rollup
  INSERT INTO kpi_aggregations (
    organization_id,
    metric_date,
    period_type,
    total_revenue,
    total_costs,
    gross_profit,
    net_profit,
    jobs_completed,
    jobs_scheduled,
    on_time_completion_rate,
    cost_per_job,
    created_at
  )
  SELECT 
    p_organization_id,
    v_week_start,
    'weekly',
    COALESCE(SUM(total_revenue), 0),
    COALESCE(SUM(total_costs), 0),
    COALESCE(SUM(gross_profit), 0),
    COALESCE(SUM(net_profit), 0),
    COALESCE(SUM(jobs_completed), 0),
    COALESCE(SUM(jobs_scheduled), 0),
    CASE WHEN SUM(jobs_scheduled) > 0 
      THEN (SUM(jobs_completed)::DECIMAL / SUM(jobs_scheduled)) * 100 
      ELSE 0 
    END,
    CASE WHEN SUM(jobs_completed) > 0 
      THEN SUM(total_costs) / SUM(jobs_completed) 
      ELSE 0 
    END,
    NOW()
  FROM kpi_aggregations
  WHERE organization_id = p_organization_id
    AND period_type = 'daily'
    AND metric_date >= v_week_start
    AND metric_date < v_week_start + INTERVAL '7 days'
    AND truck_id IS NULL
  ON CONFLICT (organization_id, metric_date, period_type, truck_id) 
  DO UPDATE SET
    total_revenue = EXCLUDED.total_revenue,
    total_costs = EXCLUDED.total_costs,
    gross_profit = EXCLUDED.gross_profit,
    net_profit = EXCLUDED.net_profit,
    jobs_completed = EXCLUDED.jobs_completed,
    jobs_scheduled = EXCLUDED.jobs_scheduled,
    on_time_completion_rate = EXCLUDED.on_time_completion_rate,
    cost_per_job = EXCLUDED.cost_per_job;

  -- Monthly rollup
  INSERT INTO kpi_aggregations (
    organization_id,
    metric_date,
    period_type,
    total_revenue,
    total_costs,
    gross_profit,
    net_profit,
    jobs_completed,
    jobs_scheduled,
    on_time_completion_rate,
    cost_per_job,
    created_at
  )
  SELECT 
    p_organization_id,
    v_month_start,
    'monthly',
    COALESCE(SUM(total_revenue), 0),
    COALESCE(SUM(total_costs), 0),
    COALESCE(SUM(gross_profit), 0),
    COALESCE(SUM(net_profit), 0),
    COALESCE(SUM(jobs_completed), 0),
    COALESCE(SUM(jobs_scheduled), 0),
    CASE WHEN SUM(jobs_scheduled) > 0 
      THEN (SUM(jobs_completed)::DECIMAL / SUM(jobs_scheduled)) * 100 
      ELSE 0 
    END,
    CASE WHEN SUM(jobs_completed) > 0 
      THEN SUM(total_costs) / SUM(jobs_completed) 
      ELSE 0 
    END,
    NOW()
  FROM kpi_aggregations
  WHERE organization_id = p_organization_id
    AND period_type = 'daily'
    AND metric_date >= v_month_start
    AND metric_date < v_month_start + INTERVAL '1 month'
    AND truck_id IS NULL
  ON CONFLICT (organization_id, metric_date, period_type, truck_id) 
  DO UPDATE SET
    total_revenue = EXCLUDED.total_revenue,
    total_costs = EXCLUDED.total_costs,
    gross_profit = EXCLUDED.gross_profit,
    net_profit = EXCLUDED.net_profit,
    jobs_completed = EXCLUDED.jobs_completed,
    jobs_scheduled = EXCLUDED.jobs_scheduled,
    on_time_completion_rate = EXCLUDED.on_time_completion_rate,
    cost_per_job = EXCLUDED.cost_per_job;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Trigger on daily_entries when submitted
DROP TRIGGER IF EXISTS trigger_kpi_on_daily_entry ON daily_entries;
CREATE TRIGGER trigger_kpi_on_daily_entry
  AFTER INSERT OR UPDATE OF is_submitted ON daily_entries
  FOR EACH ROW
  WHEN (NEW.is_submitted = true)
  EXECUTE FUNCTION calculate_daily_kpi_from_entry();

-- Trigger on jobs when status changes to completed
DROP TRIGGER IF EXISTS trigger_kpi_on_job_complete ON jobs;
CREATE TRIGGER trigger_kpi_on_job_complete
  AFTER UPDATE OF status ON jobs
  FOR EACH ROW
  EXECUTE FUNCTION calculate_kpi_from_job();

-- Also trigger on new completed jobs
DROP TRIGGER IF EXISTS trigger_kpi_on_job_insert ON jobs;
CREATE TRIGGER trigger_kpi_on_job_insert
  AFTER INSERT ON jobs
  FOR EACH ROW
  WHEN (NEW.status = 'completed')
  EXECUTE FUNCTION calculate_kpi_from_job();

-- ============================================================================
-- HELPER: Recalculate all KPIs for an organization (for backfill)
-- ============================================================================

CREATE OR REPLACE FUNCTION recalculate_all_kpis(p_organization_id UUID)
RETURNS VOID AS $$
DECLARE
  v_date DATE;
BEGIN
  -- Clear existing aggregations for this org
  DELETE FROM kpi_aggregations WHERE organization_id = p_organization_id;
  
  -- Recalculate from daily entries
  FOR v_date IN 
    SELECT DISTINCT entry_date 
    FROM daily_entries 
    WHERE organization_id = p_organization_id AND is_submitted = true
    ORDER BY entry_date
  LOOP
    -- Insert daily KPI from entries
    INSERT INTO kpi_aggregations (
      organization_id,
      metric_date,
      period_type,
      total_revenue,
      total_costs,
      gross_profit,
      jobs_completed,
      created_at
    )
    SELECT 
      p_organization_id,
      v_date,
      'daily',
      COALESCE(SUM(total_revenue), 0),
      COALESCE(SUM(fuel_cost + disposal_fees), 0),
      COALESCE(SUM(total_revenue - fuel_cost - disposal_fees), 0),
      COALESCE(SUM(total_jobs), 0),
      NOW()
    FROM daily_entries
    WHERE organization_id = p_organization_id
      AND entry_date = v_date
      AND is_submitted = true
    ON CONFLICT (organization_id, metric_date, period_type, truck_id) 
    DO UPDATE SET
      total_revenue = EXCLUDED.total_revenue,
      total_costs = EXCLUDED.total_costs,
      gross_profit = EXCLUDED.gross_profit,
      jobs_completed = EXCLUDED.jobs_completed;
    
    -- Trigger rollups
    PERFORM aggregate_kpi_rollups(p_organization_id, v_date);
  END LOOP;
END;
$$ LANGUAGE plpgsql;

