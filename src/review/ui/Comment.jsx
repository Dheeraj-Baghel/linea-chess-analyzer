// The words of the coach, or that they are on their way.
export default function Comment({ comment, waiting }) {
  if (comment) return <p className="gr-text" data-coach-level={comment.level}>{comment.sentences.join(' ')}</p>;
  return waiting ? <p className="gr-text gr-waiting" aria-label="The comment is on its way"><i /><i /><i /></p> : null;
}
