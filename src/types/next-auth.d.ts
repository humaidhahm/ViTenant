// This empty export makes this file a module, enabling proper augmentation
export {};

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      image?: string | null;
      alias?: string;
      verified?: boolean;
      isBlocked?: boolean;
      isNri?: boolean;
      gender?: string | null;
      yearOfStudy?: number | null;
      onboardingComplete?: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    alias?: string;
    verified?: boolean;
    isBlocked?: boolean;
    isNri?: boolean;
    gender?: string | null;
    yearOfStudy?: number | null;
    onboardingComplete?: boolean;
  }
}
