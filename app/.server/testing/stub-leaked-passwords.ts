const realFetch = globalThis.fetch;

globalThis.fetch = (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  return url.startsWith("https://api.pwnedpasswords.com/")
    ? Promise.resolve(new Response(""))
    : realFetch(input, init);
};
