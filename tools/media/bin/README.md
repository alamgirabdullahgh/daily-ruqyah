# vidkit — অফলাইন ভিডিও এডিট টুলকিট
প্রথমবার: `vid-setup` (নেট লাগে)। তারপর অফলাইন।
কাজ: ১) `job.json` লেখো (নমুনা: example-job.json) ২) `vid-asr job.json` -> work/subs.raw.json, হাতে মিলিয়ে subs.json (ASR ভুল করে!)
৩) `vid-run job.json` — exit 3 মানে সময়-সীমায় থেমেছে, আবার চালাও (resume)। ধাপ: matte -> sfx -> render -> mix।
আলাদা স্তর: `vid-light|vid-bgswap|vid-cards|vid-fx job.json` (শুধু ওই স্তর), `vid-render job.json test 5 20 60` = ফ্রেম যাচাই (work/test.png)।
নিয়ম: মাপ = মূল ভিডিওর অনুপাত। লাইটিং আসল দেয়াল রাখে; ব্যাকগ্রাউন্ড বদল আলাদা (bgswap.enable)। GH_TOKEN পরিবেশ-চলকে দিলে প্রতি ভাগ ‘save’ ব্রাঞ্চে জমা হয়।
গতি (১ CPU): মাস্ক ~৫ সেকেন্ড/সেকেন্ড, রেন্ডার ~৫ সেকেন্ড/সেকেন্ড। কমান্ড ৩০০ সেকেন্ডের বেশি চলে না, তাই budget=230।
`vid-cut job.json out.mp4 [gap] [pad]` — ট্রান্সক্রিপ্টের সময় দেখে নীরবতা কাটে (ট্রান্সক্রিপ্ট অসম্পূর্ণ হলে কথাও কাটা পড়ে!)।
HyperFrames: `source tools/media/hyperframes/setup.sh` -> `hf-new নাম` -> index.html লেখো -> প্রজেক্ট-ফোল্ডারে `hf-render -o out.mp4`।
