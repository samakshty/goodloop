// OWNER: Saransh. The Android app's reads. GET /api/mobile/v1/data/<path>
import { errorResponse, json } from "@/features/mobile/respond";
import { readData } from "@/features/mobile/data";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  try {
    return json(await readData(path, new URL(request.url).searchParams));
  } catch (e) {
    return errorResponse(e);
  }
}
