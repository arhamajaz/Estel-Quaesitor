import NextAuth from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

// In production, avoid instantiating PrismaClient repeatedly in dev by caching it, 
// but for standard deployments this is fine.
const prisma = new PrismaClient();

export const authOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_ID || "github_placeholder",
      clientSecret: process.env.GITHUB_SECRET || "secret_placeholder",
    }),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
        action: { label: "Action", type: "text" },
        name: { label: "Name", type: "text" }
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials.password) throw new Error("Missing credentials");
        
        const user = await prisma.user.findUnique({
          where: { email: credentials.email }
        });

        if (credentials.action === "register") {
          if (user) throw new Error("Email already in use");
          const hashedPassword = await bcrypt.hash(credentials.password, 10);
          const newUser = await prisma.user.create({
            data: { 
              email: credentials.email, 
              name: credentials.name || "User",
              password: hashedPassword 
            }
          });
          return newUser;
        }

        if (!user) throw new Error("User not found");
        if (!user.password) throw new Error("Please log in with the provider you originally registered with.");
        
        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) throw new Error("Invalid password");
        return user;
      }
    })
  ],
  session: {
    strategy: "jwt" as const,
  },
  callbacks: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    async session({ session, token }: any) {
      if (session?.user) {
        session.user.id = token.sub;
      }
      return session;
    }
  }
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
