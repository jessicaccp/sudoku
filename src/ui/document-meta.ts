export function setMetaContent(name: string, content: string, doc: Document = document): void {
  let meta = doc.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);
  if (!meta) {
    meta = doc.createElement("meta");
    meta.setAttribute("name", name);
    doc.head.append(meta);
  }
  meta.setAttribute("content", content);
}
