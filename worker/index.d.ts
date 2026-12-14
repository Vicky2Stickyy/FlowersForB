interface KV { get(key: string): Promise<string | null>; put(key: string, value: string): Promise<void> }
declare const worker: { fetch(request: Request, env: { BOUQUETS: KV }): Promise<Response> };
export default worker;
