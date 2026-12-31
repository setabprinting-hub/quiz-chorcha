# Palla · Codex V2

## পণ্যের কাঠামো

- নতুন হোম ও লাইব্রেরি একই ডেটা পড়বে। বিষয় থেকে অধ্যায়, তারপর প্রশ্ন। পাঠক স্ক্রিনে উত্তর দেওয়ার আগে ব্যাখ্যা বা সমাধানের ছবি থাকবে না।
- ডেস্কটপে সার্চ, বইয়ের পাশের প্যানেল, কিবোর্ড ও পিন করা অ্যাপ থাকবে। ছোট স্ক্রিনে নিচের নেভিগেশন, ওপরের লুকানো যায় এমন বার ও বড় টাচ টার্গেট থাকবে।
- বিদ্যমান কন্ট্রোলারগুলো একবারই লোড হবে। লাইভ রুম, মাইক্রোফোন, চ্যাট, স্কোর, শর্টকাট ও অনুমতি একই থাকবে। কোনো iframe বা অন্য সাইটে রিডাইরেক্ট নেই।
- ডেটা ডুপ্লিকেট না করে একই মূল প্রশ্নপত্র এবং সূত্রের ছয়টি অংশ ব্যবহার করা হবে। কনটেন্টের বদল ও ব্যক্তিগত ডেটা আলাদা থাকবে। ইনস্টল ও অফলাইন ক্যাশের স্কোপ আলাদা।

## পুনর্নির্মাণ

Run `python3 scripts/build-app.py` then `python3 codex-v2/build.py` from the repository root. Serve the repository root. The second builder composes the new workspace and shared feature modules in a private temporary tree. Publish both builds together whenever shared hashes change. Do not edit the generated index or catalog by hand.
