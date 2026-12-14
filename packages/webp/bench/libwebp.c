/*
 * Times libwebp for the bench:images runner: WebPDecodeRGBA on a file, or WebPEncodeRGBA
 * (quality 0-100) or WebPEncodeLosslessRGBA (quality -1) on raw RGBA pixels. Runs for
 * warmup_ms, then prints the milliseconds of each timed call, one per line, until at least
 * time_ms have passed and min_samples calls were timed.
 * Usage: libwebp-bench <file.webp> <warmup_ms> <time_ms> <min_samples>
 *        libwebp-bench <file.rgba> <width> <height> <quality> <warmup_ms> <time_ms> <min_samples>
 */
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <webp/decode.h>
#include <webp/encode.h>

static double now(void) {
	struct timespec time;
	clock_gettime(CLOCK_MONOTONIC, &time);
	return time.tv_sec * 1e3 + time.tv_nsec / 1e6;
}

/* One encode of the raw pixels, freeing the file; 0 when libwebp fails. */
static int encode(const uint8_t *pixels, int width, int height, float quality) {
	uint8_t *output = NULL;
	size_t size = quality < 0 ? WebPEncodeLosslessRGBA(pixels, width, height, width * 4, &output)
	                          : WebPEncodeRGBA(pixels, width, height, width * 4, quality, &output);
	WebPFree(output);
	return size > 0;
}

int main(int argc, char **argv) {
	if (argc != 5 && argc != 8) return 2;
	FILE *file = fopen(argv[1], "rb");
	if (!file) return 2;
	fseek(file, 0, SEEK_END);
	long size = ftell(file);
	rewind(file);
	unsigned char *bytes = malloc(size);
	if (fread(bytes, 1, size, file) != (size_t)size) return 2;
	fclose(file);
	if (argc == 8) {
		int width = atoi(argv[2]), height = atoi(argv[3]);
		float quality = atof(argv[4]);
		if ((long)width * height * 4 != size) return 2;
		double warmup = atof(argv[5]), duration = atof(argv[6]);
		int minimum = atoi(argv[7]);
		double start = now();
		for (int calls = 0; calls < 3 || now() - start < warmup; calls++) {
			if (!encode(bytes, width, height, quality)) return 1;
		}
		start = now();
		for (int samples = 0; samples < minimum || now() - start < duration; samples++) {
			double before = now();
			encode(bytes, width, height, quality);
			printf("%.4f\n", now() - before);
		}
		return 0;
	}
	double warmup = atof(argv[2]), duration = atof(argv[3]);
	int minimum = atoi(argv[4]), width, height;
	double start = now();
	for (int calls = 0; calls < 3 || now() - start < warmup; calls++) {
		uint8_t *pixels = WebPDecodeRGBA(bytes, size, &width, &height);
		if (!pixels) return 1;
		WebPFree(pixels);
	}
	start = now();
	for (int samples = 0; samples < minimum || now() - start < duration; samples++) {
		double before = now();
		WebPFree(WebPDecodeRGBA(bytes, size, &width, &height));
		printf("%.4f\n", now() - before);
	}
	return 0;
}
