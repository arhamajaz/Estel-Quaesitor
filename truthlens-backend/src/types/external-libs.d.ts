declare module "bcrypt" {
  export function hash(data: string, saltOrRounds: number | string): Promise<string>;
  export function compare(data: string, encrypted: string): Promise<boolean>;
}

declare module "jsonwebtoken" {
  export interface JwtPayload {
    [key: string]: unknown;
  }

  export function sign(
    payload: string | object | Buffer,
    secretOrPrivateKey: string,
    options?: { expiresIn?: string | number }
  ): string;

  export function verify(
    token: string,
    secretOrPublicKey: string
  ): string | JwtPayload;

  const jsonwebtoken: {
    sign: typeof sign;
    verify: typeof verify;
  };

  export default jsonwebtoken;
}
