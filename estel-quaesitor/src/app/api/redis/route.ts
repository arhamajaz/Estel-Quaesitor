import { createClient } from 'redis';
import { NextResponse } from 'next/server';

// We establish the connection inside the handler to prevent Next.js build hanging
// and pass the URL from your newly updated .env file!
export const POST = async () => {
  try {
    const redis = await createClient({ 
      url: process.env.KV_REST_API_REDIS_URL 
    }).connect();

    // Fetch data from Redis
    const result = await redis.get("item");
    
    // Optional: disconnect after use for serverless environments
    // await redis.disconnect();

    // Return the result in the response
    return new NextResponse(JSON.stringify({ result }), { status: 200 });
  } catch (error) {
    const err = error instanceof Error ? error.message : "Unknown error";
    return new NextResponse(JSON.stringify({ error: err }), { status: 500 });
  }
};
