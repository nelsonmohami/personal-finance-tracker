import { getContainer } from "@/infrastructure/container";

export async function GET(request: Request): Promise<Response> {
  return getContainer().authRouteHandlers.GET(request);
}

export async function POST(request: Request): Promise<Response> {
  return getContainer().authRouteHandlers.POST(request);
}
