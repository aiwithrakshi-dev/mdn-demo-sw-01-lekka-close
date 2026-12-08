// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { createTRPCReact } from "@trpc/react-query";
import type { AppRouter } from "../../../server/routers";

export const trpc = createTRPCReact<AppRouter>();
