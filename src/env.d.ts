declare namespace App {
  interface Locals {
    resolveContentLink?: (href: string, image?: boolean) => string | undefined;
  }
}
