# What SnaKt has verified

[SnaKt](https://github.com/korrektness/jormungandr) is a Kotlin compiler plugin that proves code correct against
specifications written in Kotlin. A proof covers every input the specification allows, where a test covers the inputs
it runs.

This page lists what we have proved about real code, and what each proof leaves out.

## kotlinx.serialization: writing and reading protobuf integers

**Claim.** When [kotlinx.serialization](https://github.com/Kotlin/kotlinx.serialization) 1.12.0 writes an `Int` or
`Long` in its default protobuf format, the bytes it stores for that number can only be read back as the same number.
This holds if the reader starts at the first of those bytes and neither step fails.

- **Code:** the library's own source, with only specifications added. A script checks that removing them gives the
  original files back.
- **How it is proved:** writing and reading are two separate proofs that share one condition on the bytes. The reading
  proof covers any input, not only what the library wrote: the result is the number encoded in the bytes, cut to 32 or
  64 bits.
- **Assumes:** the reader is still inside the message it is reading, the output is smaller than 2<sup>30</sup> bytes, no
  other thread interferes, and one standard library function (`takeHighestOneBit`) behaves as we specified. A malformed
  string length can break the first assumption; an open
  [pull request](https://github.com/Kotlin/kotlinx.serialization/pull/3314) adds the missing check.
- **Not covered:** whole messages, field headers, signed (ZigZag) and fixed-width integers, and whether writing or
  reading fails with an exception. The proof is about the source compiled for the JVM, not the published binaries.
- **Tested against mistakes:** we put 22 bugs into the functions that store and read these numbers, one at a time, and
  SnaKt rejected each one.
- **Check it:** the proof source is not public yet.

## Array sorting, fully specified

**Claim.** `insertionSort` and `selectionSort` on an `IntArray` leave the array sorted, with the same elements it had
before.

```kotlin
fun insertionSort(arr: @Unique @Borrowed IntArray) {
    postconditions<Unit> {
        forAll<Int> { i ->
            forAll<Int> { j ->
                (0 <= i && i < j && j < arr.size) implies (arr[i] <= arr[j])
            }
        }
        contents(arr) == old(contents(arr))
    }
    // ...
```

- **Code:** written for SnaKt.
- **Not covered:** termination.
- **Check it:**
  [insertion sort](https://github.com/korrektness/jormungandr/blob/main/formver.compiler-plugin/testData/programs/algorithms/insertion_sort/insertion_sort_array.kt),
  [selection sort](https://github.com/korrektness/jormungandr/blob/main/formver.compiler-plugin/testData/programs/algorithms/permutation/permutation_array.kt).
  In a checkout, run `agent-scripts/test.sh --verify insertion_sort_array`.

## Wire: reading protobuf integers

**Claim.** `readVarint32` in [Wire](https://github.com/square/wire), Square's protobuf library, returns the low 32 bits
of the integer encoded in the bytes it reads, and does not change its input.

- **Code:** a copy of Wire's function, with every change listed.
- **Security fixes:** SnaKt rejects the reader as it was before the fixes for
  [CVE-2026-63126](https://github.com/advisories/GHSA-9rm7-3qhh-h2mc) and
  [GHSA-7xpr-hc2w-34m9](https://github.com/advisories/GHSA-7xpr-hc2w-34m9), at the lines the fixes changed. Both
  advisories were public before we wrote the proofs.
- **Not covered:** what happens when the function throws.
- **Check it:** the proof source is not public yet.

## kotlinx.collections.immutable: two bugs reproduced

**Claim.** SnaKt's errors include the cause of two known bugs, and disappear at those places in the fixed code.

- [Issue 294](https://github.com/Kotlin/kotlinx.collections.immutable/issues/294): bulk set operations lose or
  duplicate elements. SnaKt reports the seven calls in the set's trie code that the upstream fix changed.
- [Issue 356](https://github.com/Kotlin/kotlinx.collections.immutable/issues/356), open: `removingAll` on a list can
  return nulls.
- **Code:** the library's own source, with specifications added.
- **Not covered:** the rest of the two files, where 144 other errors remain unproved. Both bugs were known before we
  wrote the specifications.
- **Check it:** the [report](https://github.com/korrektness/verified-kotlinx-collections-immutable/blob/main/VERIFICATION.md)
  has the specifications and full error lists. `scripts/reproduce.sh` in that repository reruns everything.

## AndroidAPS: an insulin pump schedule

**Claim.** In the fixed code that turns a basal insulin schedule into commands for the Omnipod Dash pump, every
half-hour slot is covered once and in order, and each command's total equals the sum of its slots.

- **Code:** a rewritten copy of one function from [AndroidAPS](https://github.com/nightscout/AndroidAPS), with every
  change listed.
- **The bug:** SnaKt rejects the version in release 4.0.1, where a total could overflow. It was
  [reported](https://github.com/nightscout/AndroidAPS/issues/5718) before our proof and has been
  [fixed](https://github.com/nightscout/AndroidAPS/pull/5720).
- **Not covered:** the bytes sent to the pump, and the rest of the app.
- **Check it:** the proof source is not public yet.

## SnaKt at scale

We ran SnaKt's default checks on code with no annotations. They look for integer overflow, out-of-bounds access,
division by zero and ownership errors.

| Code | Function bodies | Pass | Share |
|:--|--:|--:|--:|
| Kotlin 2.3.0 compiler, `checkers` module | 1,874 | 1,727 | 92% |
| Ktor 3.6.0, 13 of 122 modules | 4,118 | 3,541 | 86% |

Many of these functions are short, and passing says nothing about whether a function computes the right result. The
measurement data is not public yet.

## What every proof relies on

SnaKt, the Viper verifier and the Z3 solver are assumed correct. Unless an entry says otherwise, a proof covers calls
that return normally. [Soundness and trust](https://github.com/korrektness/jormungandr/blob/main/docs/soundness.md) has
the details.
