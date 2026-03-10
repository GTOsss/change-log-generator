git log --pretty=format:"%H" --no-merges | while read commit_hash; do
    echo -n "shortHash: $(git rev-parse --short $commit_hash) "
    git show --stat $commit_hash | tail -1
done