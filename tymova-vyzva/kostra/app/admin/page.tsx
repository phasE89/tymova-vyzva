import type { Metadata } from "next";
import config from "@/vyzva.config";
import { Admin } from "./admin";
import "./admin.css";
import { capital, coach } from "@/lib/words";

export const metadata: Metadata = { title: `${capital(coach.who)} – ${config.team}` };
export default function Page() { return <Admin />; }
