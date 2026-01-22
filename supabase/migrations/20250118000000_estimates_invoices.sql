-- Estimates & Invoices Schema
-- Operations Management System v1.0.0

-- ============================================
-- LOAD SIZE PRICE LIST (Reference Data)
-- ============================================
CREATE TABLE IF NOT EXISTS public.load_size_prices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    load_size TEXT NOT NULL,
    price_low DECIMAL(10,2) NOT NULL,
    price_high DECIMAL(10,2) NOT NULL,
    description TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- LABOR MODIFIERS (Additional labor charges)
-- ============================================
CREATE TABLE IF NOT EXISTS public.labor_modifiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    description TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- ESTIMATE MANDATORY NOTES
-- ============================================
CREATE TABLE IF NOT EXISTS public.estimate_mandatory_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    note_text TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- ESTIMATES
-- ============================================
CREATE TYPE estimate_status AS ENUM ('draft', 'sent', 'accepted', 'declined', 'expired', 'converted');

CREATE TABLE IF NOT EXISTS public.estimates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    estimate_number TEXT NOT NULL,
    job_id UUID REFERENCES public.calls(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    
    -- Customer info (denormalized for when customer record doesn't exist)
    customer_name TEXT NOT NULL,
    customer_email TEXT,
    customer_phone TEXT,
    customer_address TEXT,
    
    status estimate_status NOT NULL DEFAULT 'draft',
    estimate_date DATE NOT NULL DEFAULT CURRENT_DATE,
    valid_until DATE,
    
    -- Pricing
    low_estimate DECIMAL(10,2) NOT NULL DEFAULT 0,
    high_estimate DECIMAL(10,2) NOT NULL DEFAULT 0,
    subtotal_low DECIMAL(10,2) NOT NULL DEFAULT 0,
    subtotal_high DECIMAL(10,2) NOT NULL DEFAULT 0,
    
    -- Discount
    discount_amount DECIMAL(10,2) DEFAULT 0,
    discount_type TEXT CHECK (discount_type IN ('fixed', 'percentage')),
    discount_reason TEXT,
    
    -- Totals after discount
    total_low DECIMAL(10,2) NOT NULL DEFAULT 0,
    total_high DECIMAL(10,2) NOT NULL DEFAULT 0,
    
    -- Scope of work
    scope_of_work TEXT,
    items_description TEXT,
    special_conditions TEXT,
    
    -- Notes
    internal_notes TEXT,
    
    -- Timestamps
    sent_at TIMESTAMPTZ,
    accepted_at TIMESTAMPTZ,
    declined_at TIMESTAMPTZ,
    
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    UNIQUE(organization_id, estimate_number)
);

-- ============================================
-- ESTIMATE LINE ITEMS
-- ============================================
CREATE TYPE estimate_line_type AS ENUM ('base_load', 'additional_load', 'labor', 'custom');

CREATE TABLE IF NOT EXISTS public.estimate_line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    estimate_id UUID NOT NULL REFERENCES public.estimates(id) ON DELETE CASCADE,
    line_type estimate_line_type NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    price_low DECIMAL(10,2) NOT NULL DEFAULT 0,
    price_high DECIMAL(10,2) NOT NULL DEFAULT 0,
    is_optional BOOLEAN NOT NULL DEFAULT false,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- INVOICES
-- ============================================
CREATE TYPE invoice_status AS ENUM ('draft', 'sent', 'viewed', 'paid', 'partially_paid', 'overdue', 'void');
CREATE TYPE payment_terms AS ENUM ('due_on_receipt', 'net_7', 'net_15', 'net_30', 'custom');
CREATE TYPE payment_method AS ENUM ('cash', 'check', 'card', 'venmo', 'zelle', 'other');

CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
    invoice_number TEXT NOT NULL,
    
    -- Links
    estimate_id UUID REFERENCES public.estimates(id) ON DELETE SET NULL,
    job_id UUID REFERENCES public.calls(id) ON DELETE SET NULL,
    customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
    
    -- Customer info (denormalized)
    customer_name TEXT NOT NULL,
    customer_email TEXT,
    customer_phone TEXT,
    customer_address TEXT,
    
    status invoice_status NOT NULL DEFAULT 'draft',
    
    -- Dates
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    terms payment_terms NOT NULL DEFAULT 'due_on_receipt',
    
    -- Amounts
    subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    discount_type TEXT CHECK (discount_type IN ('fixed', 'percentage')),
    discount_reason TEXT,
    tax_rate DECIMAL(5,2) DEFAULT 0,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL DEFAULT 0,
    
    -- Payment tracking
    amount_paid DECIMAL(10,2) NOT NULL DEFAULT 0,
    balance_due DECIMAL(10,2) NOT NULL DEFAULT 0,
    payment_method payment_method,
    paid_at TIMESTAMPTZ,
    
    -- Notes
    notes TEXT,
    internal_notes TEXT,
    
    -- Timestamps
    sent_at TIMESTAMPTZ,
    viewed_at TIMESTAMPTZ,
    
    created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    UNIQUE(organization_id, invoice_number)
);

-- ============================================
-- INVOICE LINE ITEMS
-- ============================================
CREATE TABLE IF NOT EXISTS public.invoice_line_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
    unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,
    total DECIMAL(10,2) NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- INVOICE PAYMENTS (for tracking partial payments)
-- ============================================
CREATE TABLE IF NOT EXISTS public.invoice_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    payment_method payment_method NOT NULL,
    payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
    reference_number TEXT,
    notes TEXT,
    recorded_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX idx_estimates_org ON public.estimates(organization_id);
CREATE INDEX idx_estimates_status ON public.estimates(status);
CREATE INDEX idx_estimates_customer ON public.estimates(customer_id);
CREATE INDEX idx_estimates_job ON public.estimates(job_id);
CREATE INDEX idx_estimates_date ON public.estimates(estimate_date DESC);

CREATE INDEX idx_invoices_org ON public.invoices(organization_id);
CREATE INDEX idx_invoices_status ON public.invoices(status);
CREATE INDEX idx_invoices_customer ON public.invoices(customer_id);
CREATE INDEX idx_invoices_due_date ON public.invoices(due_date);
CREATE INDEX idx_invoices_estimate ON public.invoices(estimate_id);

CREATE INDEX idx_estimate_line_items_estimate ON public.estimate_line_items(estimate_id);
CREATE INDEX idx_invoice_line_items_invoice ON public.invoice_line_items(invoice_id);
CREATE INDEX idx_invoice_payments_invoice ON public.invoice_payments(invoice_id);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE public.load_size_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.labor_modifiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estimate_mandatory_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estimate_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_line_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_payments ENABLE ROW LEVEL SECURITY;

-- Load Size Prices policies
CREATE POLICY "Users can view their org load prices" ON public.load_size_prices
    FOR SELECT USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users can manage their org load prices" ON public.load_size_prices
    FOR ALL USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

-- Labor Modifiers policies
CREATE POLICY "Users can view their org labor modifiers" ON public.labor_modifiers
    FOR SELECT USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users can manage their org labor modifiers" ON public.labor_modifiers
    FOR ALL USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

-- Estimate Mandatory Notes policies
CREATE POLICY "Users can view their org mandatory notes" ON public.estimate_mandatory_notes
    FOR SELECT USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users can manage their org mandatory notes" ON public.estimate_mandatory_notes
    FOR ALL USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

-- Estimates policies
CREATE POLICY "Users can view their org estimates" ON public.estimates
    FOR SELECT USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users can manage their org estimates" ON public.estimates
    FOR ALL USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

-- Estimate Line Items policies
CREATE POLICY "Users can view estimate line items" ON public.estimate_line_items
    FOR SELECT USING (estimate_id IN (SELECT id FROM public.estimates WHERE organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid())));

CREATE POLICY "Users can manage estimate line items" ON public.estimate_line_items
    FOR ALL USING (estimate_id IN (SELECT id FROM public.estimates WHERE organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid())));

-- Invoices policies
CREATE POLICY "Users can view their org invoices" ON public.invoices
    FOR SELECT USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "Users can manage their org invoices" ON public.invoices
    FOR ALL USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

-- Invoice Line Items policies
CREATE POLICY "Users can view invoice line items" ON public.invoice_line_items
    FOR SELECT USING (invoice_id IN (SELECT id FROM public.invoices WHERE organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid())));

CREATE POLICY "Users can manage invoice line items" ON public.invoice_line_items
    FOR ALL USING (invoice_id IN (SELECT id FROM public.invoices WHERE organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid())));

-- Invoice Payments policies
CREATE POLICY "Users can view invoice payments" ON public.invoice_payments
    FOR SELECT USING (invoice_id IN (SELECT id FROM public.invoices WHERE organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid())));

CREATE POLICY "Users can manage invoice payments" ON public.invoice_payments
    FOR ALL USING (invoice_id IN (SELECT id FROM public.invoices WHERE organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid())));

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function to generate next estimate number
CREATE OR REPLACE FUNCTION generate_estimate_number(org_id UUID)
RETURNS TEXT AS $$
DECLARE
    year_part TEXT;
    next_num INTEGER;
    result TEXT;
BEGIN
    year_part := TO_CHAR(CURRENT_DATE, 'YYYY');
    
    SELECT COALESCE(MAX(
        CAST(SUBSTRING(estimate_number FROM 'EST-\d{4}-(\d+)') AS INTEGER)
    ), 0) + 1
    INTO next_num
    FROM public.estimates
    WHERE organization_id = org_id
    AND estimate_number LIKE 'EST-' || year_part || '-%';
    
    result := 'EST-' || year_part || '-' || LPAD(next_num::TEXT, 4, '0');
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to generate next invoice number
CREATE OR REPLACE FUNCTION generate_invoice_number(org_id UUID)
RETURNS TEXT AS $$
DECLARE
    year_part TEXT;
    next_num INTEGER;
    result TEXT;
BEGIN
    year_part := TO_CHAR(CURRENT_DATE, 'YYYY');
    
    SELECT COALESCE(MAX(
        CAST(SUBSTRING(invoice_number FROM 'INV-\d{4}-(\d+)') AS INTEGER)
    ), 0) + 1
    INTO next_num
    FROM public.invoices
    WHERE organization_id = org_id
    AND invoice_number LIKE 'INV-' || year_part || '-%';
    
    result := 'INV-' || year_part || '-' || LPAD(next_num::TEXT, 4, '0');
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to calculate invoice due date based on terms
CREATE OR REPLACE FUNCTION calculate_due_date(invoice_date DATE, terms payment_terms)
RETURNS DATE AS $$
BEGIN
    CASE terms
        WHEN 'due_on_receipt' THEN RETURN invoice_date;
        WHEN 'net_7' THEN RETURN invoice_date + INTERVAL '7 days';
        WHEN 'net_15' THEN RETURN invoice_date + INTERVAL '15 days';
        WHEN 'net_30' THEN RETURN invoice_date + INTERVAL '30 days';
        ELSE RETURN invoice_date;
    END CASE;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update estimate totals when line items change
CREATE OR REPLACE FUNCTION update_estimate_totals()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.estimates
    SET 
        subtotal_low = (SELECT COALESCE(SUM(price_low), 0) FROM public.estimate_line_items WHERE estimate_id = COALESCE(NEW.estimate_id, OLD.estimate_id) AND NOT is_optional),
        subtotal_high = (SELECT COALESCE(SUM(price_high), 0) FROM public.estimate_line_items WHERE estimate_id = COALESCE(NEW.estimate_id, OLD.estimate_id)),
        updated_at = NOW()
    WHERE id = COALESCE(NEW.estimate_id, OLD.estimate_id);
    
    -- Recalculate totals with discount
    UPDATE public.estimates
    SET 
        total_low = GREATEST(0, subtotal_low - COALESCE(discount_amount, 0)),
        total_high = GREATEST(0, subtotal_high - COALESCE(discount_amount, 0)),
        low_estimate = GREATEST(0, subtotal_low - COALESCE(discount_amount, 0)),
        high_estimate = GREATEST(0, subtotal_high - COALESCE(discount_amount, 0))
    WHERE id = COALESCE(NEW.estimate_id, OLD.estimate_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_estimate_totals
AFTER INSERT OR UPDATE OR DELETE ON public.estimate_line_items
FOR EACH ROW EXECUTE FUNCTION update_estimate_totals();

-- Trigger to update invoice totals when line items change
CREATE OR REPLACE FUNCTION update_invoice_totals()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.invoices
    SET 
        subtotal = (SELECT COALESCE(SUM(total), 0) FROM public.invoice_line_items WHERE invoice_id = COALESCE(NEW.invoice_id, OLD.invoice_id)),
        updated_at = NOW()
    WHERE id = COALESCE(NEW.invoice_id, OLD.invoice_id);
    
    -- Recalculate total with discount and tax
    UPDATE public.invoices
    SET 
        tax_amount = (subtotal - COALESCE(discount_amount, 0)) * COALESCE(tax_rate, 0) / 100,
        total = (subtotal - COALESCE(discount_amount, 0)) + ((subtotal - COALESCE(discount_amount, 0)) * COALESCE(tax_rate, 0) / 100),
        balance_due = total - amount_paid
    WHERE id = COALESCE(NEW.invoice_id, OLD.invoice_id);
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_invoice_totals
AFTER INSERT OR UPDATE OR DELETE ON public.invoice_line_items
FOR EACH ROW EXECUTE FUNCTION update_invoice_totals();

-- Trigger to update invoice balance when payment recorded
CREATE OR REPLACE FUNCTION update_invoice_on_payment()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE public.invoices
    SET 
        amount_paid = (SELECT COALESCE(SUM(amount), 0) FROM public.invoice_payments WHERE invoice_id = NEW.invoice_id),
        balance_due = total - (SELECT COALESCE(SUM(amount), 0) FROM public.invoice_payments WHERE invoice_id = NEW.invoice_id),
        status = CASE 
            WHEN total <= (SELECT COALESCE(SUM(amount), 0) FROM public.invoice_payments WHERE invoice_id = NEW.invoice_id) THEN 'paid'::invoice_status
            WHEN (SELECT COALESCE(SUM(amount), 0) FROM public.invoice_payments WHERE invoice_id = NEW.invoice_id) > 0 THEN 'partially_paid'::invoice_status
            ELSE status
        END,
        paid_at = CASE 
            WHEN total <= (SELECT COALESCE(SUM(amount), 0) FROM public.invoice_payments WHERE invoice_id = NEW.invoice_id) THEN NOW()
            ELSE paid_at
        END,
        updated_at = NOW()
    WHERE id = NEW.invoice_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_invoice_on_payment
AFTER INSERT ON public.invoice_payments
FOR EACH ROW EXECUTE FUNCTION update_invoice_on_payment();

-- ============================================
-- CUSTOMERS TABLE (if not exists)
-- ============================================
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'customers') THEN
        CREATE TABLE public.customers (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
            name TEXT NOT NULL,
            email TEXT,
            phone TEXT,
            address TEXT,
            city TEXT,
            state TEXT,
            zip_code TEXT,
            notes TEXT,
            is_commercial BOOLEAN NOT NULL DEFAULT false,
            default_payment_terms payment_terms DEFAULT 'due_on_receipt',
            created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX idx_customers_org ON public.customers(organization_id);
        CREATE INDEX idx_customers_name ON public.customers(name);
        CREATE INDEX idx_customers_phone ON public.customers(phone);

        ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

        CREATE POLICY "Users can view their org customers" ON public.customers
            FOR SELECT USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));

        CREATE POLICY "Users can manage their org customers" ON public.customers
            FOR ALL USING (organization_id IN (SELECT organization_id FROM public.users WHERE id = auth.uid()));
    END IF;
END $$;

-- ============================================
-- SEED DEFAULTS FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION seed_estimate_defaults(org_id UUID)
RETURNS void AS $$
BEGIN
    -- Insert load size prices if none exist
    IF NOT EXISTS (SELECT 1 FROM public.load_size_prices WHERE organization_id = org_id) THEN
        INSERT INTO public.load_size_prices (organization_id, load_size, price_low, price_high, description, sort_order) VALUES
        (org_id, '1/8 Load (Minimum)', 99, 150, 'Small items, fits in corner of truck. Good for: small furniture piece, few boxes, single appliance.', 1),
        (org_id, '1/4 Load', 150, 250, 'Quarter truck capacity. Good for: small room cleanout, few pieces of furniture, garage corner.', 2),
        (org_id, '1/3 Load', 225, 350, 'One-third truck capacity. Good for: single room, small apartment items, moderate garage cleanout.', 3),
        (org_id, '1/2 Load', 300, 450, 'Half truck capacity. Good for: 1-2 room cleanout, small apartment, basement or attic partial.', 4),
        (org_id, '3/4 Load', 400, 550, 'Three-quarters truck capacity. Good for: multi-room cleanout, large apartment, significant garage/basement.', 5),
        (org_id, 'Full Load', 500, 700, 'Full truck capacity. Good for: whole house cleanout, estate cleanout, full garage + basement.', 6),
        (org_id, '1.5 Loads', 750, 1000, 'One and a half truck loads. Good for: large home, hoarder situation start, commercial cleanout.', 7),
        (org_id, '2+ Loads', 1000, 1500, 'Two or more full loads. Good for: large estate, severe hoarder, commercial/industrial.', 8);
    END IF;

    -- Insert labor modifiers if none exist
    IF NOT EXISTS (SELECT 1 FROM public.labor_modifiers WHERE organization_id = org_id) THEN
        INSERT INTO public.labor_modifiers (organization_id, name, price, description, sort_order) VALUES
        (org_id, 'Stairs (per flight)', 25, 'Additional charge per flight of stairs items must be carried', 1),
        (org_id, 'Long Carry (50+ ft)', 25, 'Items located far from truck parking', 2),
        (org_id, 'Heavy Item (300+ lbs)', 50, 'Extra heavy items requiring special handling', 3),
        (org_id, 'Difficult Access', 35, 'Tight spaces, narrow hallways, or complex navigation', 4),
        (org_id, 'Same Day Service', 50, 'Rush/same day scheduling premium', 5),
        (org_id, 'After Hours', 75, 'Service outside normal business hours', 6);
    END IF;

    -- Insert mandatory notes if none exist
    IF NOT EXISTS (SELECT 1 FROM public.estimate_mandatory_notes WHERE organization_id = org_id) THEN
        INSERT INTO public.estimate_mandatory_notes (organization_id, note_text, sort_order) VALUES
        (org_id, 'All estimates are volume-based. Final pricing depends on the actual amount of space used in the truck.', 1),
        (org_id, 'We are fully licensed & insured.', 2),
        (org_id, 'Payment is due at job completion.', 3);
    END IF;
END;
$$ LANGUAGE plpgsql;

