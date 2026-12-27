import {auth} from "@/auth";

/**
 * Whether the visitor may add and change matches and results. Everyone may, unless
 * REQUIRE_LOGIN is set; then only logged in users.
 */
export async function mayEdit(): Promise<boolean> {
    if (!process.env.REQUIRE_LOGIN) {
        return true;
    }
    const session = await auth();
    return !!session?.user;
}

export function unauthorizedResponse(): Response {
    return Response.json({error: "Unauthorized"}, {status: 401});
}
