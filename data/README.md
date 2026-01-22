# Data Directory

This directory is for seed data and examples. **Never commit production or customer data to version control.**

## Structure

- `seed/` - Example seed data for demonstration purposes
- `examples/` - Sample data files showing the expected format
- Production data files should be excluded by `.gitignore`

## Seed Data Files

The seed data files in the `seed/` directory contain realistic but fictional data to help you:

1. **Test the application** - Verify all features work correctly
2. **Demonstrate functionality** - Show potential customers what the system can do
3. **Train new users** - Provide safe data for learning the system

## Creating Your Own Data

To import your own data:

1. Review the example files to understand the required format
2. Prepare your CSV files matching the structure
3. Use the import features in the application dashboard
4. Always backup your database before importing large datasets

## Security Note

The `.gitignore` file is configured to exclude:
- `*.csv` files in the root data directory
- `/data/production/` - for production backups
- `/data/exports/` - for data exports
- `/data/backups/` - for backup files

Keep your production data secure and never commit it to the repository!

