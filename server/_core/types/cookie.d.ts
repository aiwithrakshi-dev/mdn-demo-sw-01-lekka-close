// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
declare module "cookie" {
  export function parse(
    str: string,
    options?: Record<string, unknown>
  ): Record<string, string>;
}
