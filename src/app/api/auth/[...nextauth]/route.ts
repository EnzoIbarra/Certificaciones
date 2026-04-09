import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/lib/auth";

export { authOptions };

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };

export async function OPTIONS(request: Request) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Allow': 'GET, POST, OPTIONS',
      'Content-Type': 'application/json'
    },
  });
}
