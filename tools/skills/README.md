# সফটওয়্যার-কাজের স্কিল (GitHub থেকে নামানো, vendored — নেট ছাড়াই পড়া যায়)
বসাতে: `tools/skills/install.sh` (-> ~/.claude/skills)। প্রতিটির SOURCE.txt-এ রিপো/কমিট/লাইসেন্স।

| স্কিল | কী করে | কখন | লাইসেন্স |
|---|---|---|---|
| superpowers (১৫টি) | brainstorming → writing-plans → executing-plans/subagent-driven-development, TDD, systematic-debugging, code-review, git-worktrees, verification-before-completion | নতুন ফিচার/বড় কাজ: প্ল্যান→ভাগ→টেস্ট | MIT |
| unslop-ui | ওয়েবসাইট/UI থেকে "AI slop" (টেল) বাদ দেয়: build ও audit মোড, স্ক্যানার (scripts/) | ল্যান্ডিং পেজ, ড্যাশবোর্ড | MIT |
| impeccable | ডিজাইন-দক্ষতা + কমান্ড (/audit /polish /critique /bolder /quieter /colorize /animate…) | ফ্রন্টএন্ড ডিজাইন/রিডিজাইন | Apache-2.0 |
| graphify | কোডবেসকে গ্রাফে (graphify-out/graph.json, GRAPH_REPORT.md); নতুন সেশন সব ফাইল না পড়ে গ্রাফ দেখে | বড় রিপো ধরার আগে: `graphify update .` (LLM লাগে না) | দেখো SOURCE.txt |
| rea (reverse-engineer-anything) | বাইনারি/অ্যাপ/APK/ওয়েবের আচরণ বোঝার কর্মপদ্ধতি; MCP লঞ্চার আছে `tools/rea/` | শুধু নিজের বা অনুমতিপ্রাপ্ত সফটওয়্যারে | MIT |

নোট: "unslop" নামে অনেক রিপো আছে (বেশিরভাগ লেখার জন্য)। এখানে UI-র জন্যটা (JCarterJohnson/vibecoded-design-tells) নেওয়া হয়েছে। graphify-র PyPI নাম `graphifyy`। যাচাই: graphify CLI চালিয়ে দেখা হয়েছে (কোড-গ্রাফ, LLM ছাড়া); বাকি স্কিল ফাইল কেবল নামানো, চালিয়ে পরীক্ষা হয়নি।
