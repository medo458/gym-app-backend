import dns from "node:dns";
import mongoose from "mongoose";

const configureDns = () => {
  const servers = process.env.DNS_SERVERS?.split(",")
    .map((server) => server.trim())
    .filter(Boolean);

  if (servers?.length) {
    dns.setServers(servers);
  }
};

export const connectDB = async () => {
  try {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
      throw new Error("MONGODB_URI is missing from your environment.");
    }

    configureDns();
    await mongoose.connect(uri);
    console.log("MongoDB connected ");
  } catch (error) {
    console.error("MongoDB connection failed", error);
    process.exit(1);
  }
};
