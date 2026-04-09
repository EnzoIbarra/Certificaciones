import "next-auth";
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  /**
   * Extiende la interfaz User para incluir role
   */
  interface User {
    role?: string;
    id?: string;
  }

  /**
   * Extiende la interfaz Session para incluir user.role
   */
  interface Session {
    user: {
      id?: string;
      role?: string;
    } & DefaultSession["user"];
  }

  /**
   * Extiende la interfaz JWT para incluir role
   */
  interface JWT {
    id?: string;
    role?: string;
  }
}
