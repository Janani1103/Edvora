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

// Only configure public DNS if using MongoDB Atlas SRV URI
const uriToCheck = process.env.MONGO_URI || process.env.MONGODB_URI || "";
if (uriToCheck.startsWith("mongodb+srv://")) {
  try {
    dns.setServers(['8.8.8.8', '8.8.4.4', '1.1.1.1', '1.0.0.1']);
    // Fallback dns.lookup for *.mongodb.net to use dns.resolve4 (c-ares / public DNS)
    // because Windows getaddrinfo() ignores dns.setServers() and may return ENOTFOUND on ISP DNS.
    const origLookup = dns.lookup;
    dns.lookup = (hostname, options, callback) => {
      if (typeof options === "function") {
        callback = options;
        options = {};
      }
      if (hostname && hostname.endsWith(".mongodb.net")) {
        return dns.resolve4(hostname, (err, addresses) => {
          if (!err && addresses && addresses.length > 0) {
            if (options && options.all) {
              return callback(null, addresses.map((address) => ({ address, family: 4 })));
            }
            return callback(null, addresses[0], 4);
          }
          return origLookup.call(dns, hostname, options, callback);
        });
      }
      return origLookup.call(dns, hostname, options, callback);
    };
  } catch (dnsErr) {
    // Custom DNS setting may not be permitted in some container environments; proceed with default
  }
}

export const connectDB = async () => {
  try {
    let uri = process.env.MONGO_URI || process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/lms?directConnection=true";
    
    // Auto-add directConnection for local mongodb standalone instances if not present
    if (uri.includes("127.0.0.1") || uri.includes("localhost")) {
      if (!uri.includes("directConnection")) {
        uri += (uri.includes("?") ? "&" : "?") + "directConnection=true";
      }
    }
    
    console.log(`🔌 Attempting MongoDB connection to: ${uri.replace(/\/\/[^@]*@/, '//***:***@')} ...`);
    
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 30000,
      family: 4,
    });
    
    console.log("✅ Database Connected Successfully");
    return true;
  } catch (err) {
    console.error("❌ DB connect error:", err.message);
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

