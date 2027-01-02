declare namespace App {
  interface Locals {
    resolveContentLink?: (href: string, image?: boolean) => string | undefined;
    resolveXmindEmbed?: (href: string) => import('./lib/markdown-links').XmindEmbed | undefined;
  }
}
