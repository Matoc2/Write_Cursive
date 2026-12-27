# Write Cursive

英単語を入力し、万年筆の動きを見てから同じ形をなぞる、ブラウザ用の筆記体練習アプリです。

## 使い方

1. フォルダを展開し、`docs/index.html` をChromeまたはEdgeで開きます。ファイルを編集する場合はVS Codeでプロジェクト全体を開きます。
2. 半角の英字を入力します。1文字から練習できます。数字、空白、記号は使えません。辞書照合は行いません。
3. 「再生」を押します。速度は0.25〜2倍で、バーを動かすと途中から見直せます。
4. 練習帳をマウス、ペン、指でなぞります。慣れたら「なぞり書き」をオフにして書いてみましょう。

単語の変更や再読み込みで筆跡は消えます。アプリは入力内容と筆跡を外部送信しません。Web版ではホスティング先へのアクセスは発生します。

## 構成と設計

| ファイル | 役割 |
| --- | --- |
| docs/index.html | 入力欄、操作ボタン、見本と練習帳のSVG |
| docs/style.css | レイアウト、画面幅に応じた表示、手書き領域のタッチ操作 |
| docs/alphabet.js | 英字52字の送り幅と、ペンを置いてから離すまでの軌跡 |
| docs/app.js | 入力判定、単語の組み立て、再生、手書き操作 |
| tests/check.cjs | Node.js標準機能によるデータと参照の検査 |

実行時の依存パッケージ、ビルド、DBは不要です。画面は1つで、再生位置や筆跡はタブを閉じた後に必要ないため、ブラウザ内のJavaScriptで状態を管理しています。

### 小文字 i が描かれるまで

`i: [22, 'M0 80 Q9 68 11 44 L11 70 Q11 87 22 78', 'M11 30 v1']`

最初の22は次の文字の原点を右にずらす量です。Mは開始位置への移動、Qは2次ベジェ曲線、Lは直線、vは相対的な縦移動です。末尾の短い縦線を丸いペン先で描き、点に見せます。座標は右が正のx、下が正のyです。補助線のうち基線はy=80で、上側ほど右にずらして斜体を作ります。

1. `render()` が各文字を並べ、前の本体が次の原点まで届いた場合は小文字の開始高さを合わせます。離れている画の間にはインクを出さない移動時間を設けます。
2. `getTotalLength()` で各画の長さを求め、画ごとの開始位置を累積します。
3. `frame()` が経過時間と倍率から進み具合を計算します。長時間停止後の急な飛びを抑えるため、1回の時間差を70ms以内にしています。
4. `paint()` は `stroke-dasharray` で通過した区間を表示し、同じ距離を `getPointAtLength()` に渡してペンを配置します。
5. 手書きはポインターの画面座標をSVG座標に変換し、1画ごとに独立したパスを追加します。取り消すと最後のパスが消えます。

各文字の画数は定数なので、N文字の配置と毎フレームの全画走査はどちらもO(N)です。手書きデータの量は入力点数に応じて増えます。

## 公開前の確認

プロジェクト直下で `node tests/check.cjs` を実行します。Node.js 24で確認しています。自動検査は字形の美しさや書き順の妥当性を判定しません。字形は独自の練習例で、特定の教材の認定書体ではありません。

- [ ] Hello、Apple、office、little、gym、Quickで大文字からの接続、点、横棒、下に伸びる文字を確認する。
- [ ] 大文字と小文字を個別にも再生し、52字の形と書き順を確認する。
- [ ] 一時停止、速度変更、シーク、繰り返し再生でペン先と線が一致する。
- [ ] 練習帳でガイド表示、1画取り消し、全消去が機能する。
- [ ] スマートフォンとPCで長い単語の横移動、画面回転、手書き位置を確認する。

## GitHub Pagesでの初回公開

公開先の候補は `Matoc2/Write_Cursive` です。次の操作は公開する段階で行います。公開リポジトリではREADMEとテストを含むコミット全体が閲覧できます。

1. GitHubでMatoc2にログインしていることを確認します。新規の場合は空のPublicリポジトリをWrite_Cursiveという名前で作成します。既存の履歴がある場合はそのリポジトリをcloneし、ファイルを比較して取り込んでください。
2. ZIPから始める場合は展開後、READMEのある場所で次を実行します。すでにGit初期化とorigin設定が済んでいる場合は省略します。

```powershell
git init -b main
git remote add origin https://github.com/Matoc2/Write_Cursive.git
```

3. コミットの名義はGitHubの認証と別に設定します。下のメール欄はMatoc2のGitHub Settings → Emailsにある自分のnoreplyアドレスに置き換えてください。設定はこのリポジトリ内に限定されます。

```powershell
git config --local user.name "Matoc2"
git config --local user.email "ここを本人のnoreplyアドレスに変更"
git remote -v
node tests/check.cjs
git add docs tests README.md .gitignore .gitattributes
git diff --cached --stat
```

4. 追加内容と公開先を確認し、空のリポジトリへ送信します。認証を求められたらMatoc2を使います。

```powershell
git commit -m "Add Write Cursive cursive practice app"
git push -u origin main
```

5. GitHubのSettings → Pages → Build and deploymentでDeploy from a branchを選択し、mainと /docs を指定してSaveします。デプロイ後、Pagesに表示されたURLでCSSとJSが読み込まれることを確認します。以降はmainのdocs内の更新がサイトに反映されます。

[GitHub Pagesの公開元の設定](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
