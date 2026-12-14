import os from 'node:os';
import fs from 'node:fs';
const addresses = Object.values(os.networkInterfaces()).flat().filter(address => address && address.family === 'IPv4' && !address.internal);
const lan = addresses.find(address => /^192\.168\./.test(address.address)) || addresses.find(address => /^10\./.test(address.address)) || addresses[0];
if (fs.existsSync('.env')) { console.log('mobile/.env already exists. Edit EXPO_PUBLIC_API_URL there if your IP changes.'); process.exit(0); }
if (!lan) throw new Error('No network address detected. Copy .env.example to .env and set your backend URL manually.');
fs.writeFileSync('.env', `EXPO_PUBLIC_API_URL=http://${lan.address}:4000/api\n`);
console.log(`Created mobile/.env using http://${lan.address}:4000/api. Verify this is your Wi-Fi address if you use a VPN or multiple adapters.`);
