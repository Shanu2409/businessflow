import connection from "@/lib/mongodb";
import Account from "@/models/accountUser";
import { NextResponse, NextRequest } from "next/server";

export async function POST(request) {
  try {
    await connection();

    const { username, password } = await request.json();

    console.log("username", username);

    // Exact match first so existing accounts saved with stray spaces keep working,
    // then retry with trimmed values.
    let user = await Account.findOne({
      username: username,
      password,
    });

    if (!user && typeof username === "string" && typeof password === "string") {
      // Stored values may have stray leading/trailing spaces, so match them
      // ignoring surrounding whitespace.
      const esc = (v) => v.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      user = await Account.findOne({
        username: { $regex: `^\\s*${esc(username)}\\s*$`, $options: "i" },
        password: { $regex: `^\\s*${esc(password)}\\s*$` },
      });
    }

    if (!user) {
      return NextResponse.json({ Message: "Not found" }, { status: 400 });
    }

    return NextResponse.json(user);
  } catch (error) {
    console.log(error);
    return NextResponse.json(
      { Message: "Internal Server Error" },
      { status: 500 }
    );
  }
}
