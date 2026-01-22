/*
  # Enable Self-Registration

  ## Overview
  Temporarily allows authenticated users to create organizations and user profiles
  during the registration process.

  ## Changes
  - Add policy to allow authenticated users to insert organizations
  - Add policy to allow authenticated users to insert their own user profile
  
  ## Security Note
  These policies enable self-service registration. In production, you may want
  to add additional validation or approval workflows.
*/

-- Allow authenticated users to create organizations during signup
CREATE POLICY "Users can create organizations during signup"
  ON organizations FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow users to insert their own profile during signup
CREATE POLICY "Users can create own profile during signup"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());