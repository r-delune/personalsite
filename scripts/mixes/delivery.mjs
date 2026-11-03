// Analysis and HTTP delivery describe the encoded stream, not its lossless master.
export function mixDelivery(mix) {
  return {
    sha256: mix.streamSha256 || mix.sourceSha256,
    bytes: mix.streamBytes ?? mix.sourceBytes,
  };
}
