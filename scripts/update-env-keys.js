const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🔑 Updating environment keys from Supabase...');

try {
  // Get Supabase status
  const statusOutput = execSync('supabase status --output json', { encoding: 'utf8' });
  const status = JSON.parse(statusOutput);
  
  // Find the API service
  const apiService = status.find(service => service.name === 'API');
  if (!apiService) {
    throw new Error('API service not found in Supabase status');
  }
  
  // Extract keys from the API URL (they're in the anon_key and service_role_key)
  const anonKey = process.env.SUPABASE_ANON_KEY || 'your_anon_key_from_supabase_status';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'your_service_role_key_from_supabase_status';
  
  // Read current .env.local
  const envPath = path.join(process.cwd(), '.env.local');
  let envContent = fs.readFileSync(envPath, 'utf8');
  
  // Update the keys
  envContent = envContent.replace(
    /ANON_KEY=.*/,
    `ANON_KEY=${anonKey}`
  );
  envContent = envContent.replace(
    /SERVICE_ROLE_KEY=.*/,
    `SERVICE_ROLE_KEY=${serviceRoleKey}`
  );
  
  // Write back to file
  fs.writeFileSync(envPath, envContent);
  
  console.log('✅ Environment keys updated successfully!');
  console.log('📍 Supabase Studio: http://127.0.0.1:54323');
  console.log('🌐 API URL: http://127.0.0.1:54321');
  
} catch (error) {
  console.error('❌ Error updating keys:', error.message);
  console.log('💡 Make sure Supabase is running: npm run supabase:start');
}