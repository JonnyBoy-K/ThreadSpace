declare module "argon2" {
  export type Options = Record<string, unknown>;

  export function hash(
    value: string | Buffer,
    options?: Options,
  ): Promise<string>;

  export function verify(
    digest: string,
    plain: string | Buffer,
    options?: Options,
  ): Promise<boolean>;
}
