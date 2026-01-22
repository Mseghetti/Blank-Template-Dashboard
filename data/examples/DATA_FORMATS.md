# Data Import Formats

This document describes the expected format for various data imports in the system.

## Bookings Data

**File:** `bookings.csv`

### Columns:
- `date` - Date of contact (YYYY-MM-DD format)
- `customer_name` - Full name of the customer
- `phone` - Phone number (10 digits, no formatting)
- `contact_method` - How customer contacted (Phone Call, Booking Request, Text, Other)
- `answered_by` - Staff member who handled the inquiry
- `booked` - Yes/No - Whether booking was confirmed
- `reason_not_booked` - (Optional) Reason if not booked
- `followup_1_date` - (Optional) Date of first follow-up
- `followup_1_outcome` - (Optional) Result of first follow-up
- `followup_2_date` - (Optional) Date of second follow-up
- `followup_2_outcome` - (Optional) Result of second follow-up

### Example:
```csv
date,customer_name,phone,contact_method,answered_by,booked,reason_not_booked,followup_1_date,followup_1_outcome,followup_2_date,followup_2_outcome
2026-01-15,John Smith,5551234567,Phone Call,Sarah,Yes,,,,,
2026-01-15,Jane Doe,5559876543,Booking Request,Mike,No,Price,2026-01-16,Called back,2026-01-18,Booked
```

## Daily Cost of Goods Sold (COGS)

**File:** `daily_cogs.csv`

### Columns:
- `date` - Date of expense (YYYY-MM-DD format)
- `category` - Type of expense (Fuel, Labor, Disposal, Equipment, Maintenance, etc.)
- `description` - Brief description of the expense
- `amount` - Dollar amount (numbers only, no $ symbol)
- `notes` - (Optional) Additional notes

### Example:
```csv
date,category,description,amount,notes
2026-01-15,Fuel,Truck Fuel,125.50,Regular unleaded
2026-01-15,Labor,Crew Wages,450.00,8-hour shift
```

## Best Practices

1. **Date Format** - Always use ISO format: YYYY-MM-DD (e.g., 2026-01-15)
2. **Phone Numbers** - Remove all formatting: just digits (e.g., 5551234567)
3. **Currency** - Numbers only, no $ symbol or commas (e.g., 1250.50)
4. **Text Fields** - Avoid commas in text unless necessary (they can cause CSV parsing issues)
5. **Empty Fields** - Leave empty if no data, don't use "N/A" or "null"
6. **Encoding** - Save files as UTF-8 encoding
7. **Line Endings** - Use Unix-style line endings (LF) when possible

## Importing Data

1. Navigate to Dashboard → Import
2. Select your CSV file
3. Map the columns to the system fields
4. Preview the data
5. Confirm the import

## Troubleshooting

**Common Issues:**
- **Parsing errors** - Check for unescaped commas in text fields
- **Date errors** - Verify all dates use YYYY-MM-DD format
- **Missing required fields** - Ensure all required columns are present
- **Encoding issues** - Re-save file as UTF-8 if special characters appear incorrectly

