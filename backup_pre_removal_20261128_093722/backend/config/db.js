import mongoose from "mongoose";
import dns from "dns";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Explicitly load .env from backend directory
dotenv.config({ path: path.join(__dirname, '..', '.env') });
dotenv.config();

// Attempt to set custom public DNS servers to resolve MongoDB Atlas SRV records
// when running in environments with restrictive local DNS resolvers (e.g. cloud host containers, ISPs)
try {
  dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1']);
} catch (dnsErr) {
  // Custom DNS setting may not be permitted in some container environments; proceed with default
}

export const connectDB = async () => {
  try {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb+srv://p04waptC2duu0v3K:RR589422@cluster0.yzqehug.mongodb.net/lms-main?appName=Cluster0";
    
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 15000, // 15 seconds timeout
      retryWrites: true,
      w: 'majority',
    });
    
    console.log(" Database Connected Successfully");
    return true;
  } catch (err) {
    console.error(" DB connect error:", err.message);
    console.error("\n Connection or DNS Resolution Issue Detected!");
    console.error("If using MongoDB Atlas SRV records, check your DNS or connection string.");
    console.error("\n Troubleshooting Checklist:");
    console.error("   1. Verify MONGO_URI / MONGODB_URI environment variable is set in your host settings (e.g. Render environment variables)");
    console.error("   2. Ensure 0.0.0.0/0 (all IP addresses) is allowed in MongoDB Atlas Network Access IP Access List");
    console.error("   3. Check database user username & password in MONGO_URI");
    console.error("\n Server will continue running so port health checks pass, but DB operations will fail until connected.");
    return false;
  }
};

