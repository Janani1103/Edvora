import dns from 'dns';
import net from 'net';
import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();
dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1']);

const uri = process.env.MONGO_URI;
console.log('Testing URI:', uri?.replace(/\/\/[^@]*@/, '//***:***@'));

// 1. Resolve SRV
dns.resolveSrv('_mongodb._tcp.cluster0.npogxbk.mongodb.net', (err, records) => {
  if (err) {
    console.error('❌ SRV Resolve failed:', err.message);
    return;
  }
  console.log('✅ SRV Records:', records.map(r => `${r.name}:${r.port}`));
  const target = records[0];

  // 2. Raw TCP test to first Atlas shard on port 27017
  const socket = new net.Socket();
  socket.setTimeout(5000);
  socket.on('connect', () => {
    console.log(`✅ TCP connection to Atlas (${target.name}:${target.port}) SUCCESS!`);
    socket.destroy();
    testMongoose();
  });
  socket.on('timeout', () => {
    console.error(`❌ TCP TIMEOUT to Atlas (${target.name}:${target.port}) - Port 27017 is being blocked by Firewall / Antivirus / ISP / Wi-Fi!`);
    socket.destroy();
    process.exit(1);
  });
  socket.on('error', (e) => {
    console.error(`❌ TCP ERROR to Atlas (${target.name}:${target.port}):`, e.message);
    process.exit(1);
  });
  socket.connect(target.port, target.name);
});

async function testMongoose() {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000, family: 4 });
    console.log('✅ Mongoose connected to Atlas successfully!');
    process.exit(0);
  } catch (e) {
    console.error('❌ Mongoose error:', e.message);
    process.exit(1);
  }
}
