// Test-only deterministic driver. One selected head cell does 15% more loop work.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

void count_begin(void);
uint64_t count_end(void);

static volatile uint64_t sink;

static void run(int extra) {
    const uint64_t limit = extra ? 1150000 : 1000000;
    for (uint64_t i = 0; i < limit; i++) sink += i & 1;
}

static int number(const char *line, const char *key) {
    const char *p = strstr(line, key);
    return p ? atoi(p + strlen(key)) : 0;
}

static void mark(const char *wanted) {
    char line[512];
    while (fgets(line, sizeof(line), stdin)) {
        if (line[0] == 'P') continue;
        if (line[0] == wanted[0]) return;
        exit(2);
    }
    exit(2);
}

int main(int argc, char **argv) {
    const int head = argc > 1 && strcmp(argv[1], "head") == 0;
    const int native = getenv("PERF_COUNT_SO") != NULL;
    char line[512];
    while (fgets(line, sizeof(line), stdin)) {
        const int reps = number(line, "\"reps\":");
        const int warm = number(line, "\"warm\":");
        const int extra = head && strstr(line, "\"op\":\"fmt\"") && strstr(line, "\"file\":\"table-32k.crv\"");
        const int measure = strstr(line, "\"measure\":true") != NULL;
        for (int i = 0; i < warm; i++) run(extra);
        if (measure) { puts("READY"); fflush(stdout); mark("G"); }
        if (measure && native) count_begin();
        for (int i = 0; i < reps; i++) run(extra);
        const uint64_t instructions = measure && native ? count_end() : 0;
        if (measure) { puts("DONE"); fflush(stdout); mark("R"); }
        fputs("{\"ns\":[", stdout);
        for (int i = 0; i < reps; i++) printf("%s1000000", i ? "," : "");
        printf("],\"sink\":%llu,\"instructions\":%llu}\n", (unsigned long long)sink, (unsigned long long)instructions);
        fflush(stdout);
    }
    return 0;
}
