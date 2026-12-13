module.exports = function voiceFormat(bytes) {
  const prefix = bytes.toString("latin1",0,12);
  if (prefix.startsWith("RIFF") && prefix.endsWith("WAVE")) return "audio/wav";
  if (prefix.startsWith("OggS")) return "audio/ogg";
  if (prefix.slice(4,8)==="ftyp") return "audio/mp4";
  if (bytes.subarray(0,4).toString("hex")==="1a45dfa3") return "audio/webm";
  if (prefix.startsWith("ID3") || (bytes[0]===255 && (bytes[1]&224)===224)) return "audio/mpeg";
};
