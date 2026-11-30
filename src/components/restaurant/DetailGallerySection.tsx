/** Full-width gallery — no RevealMask (whileInView often stayed clipped on detail load). */
export function DetailGallerySection({ children }: { children: React.ReactNode }) {
  return <div className="-mx-4 mb-12 sm:-mx-6">{children}</div>;
}