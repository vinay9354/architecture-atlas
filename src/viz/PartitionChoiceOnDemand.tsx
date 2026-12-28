import {lazyVisual} from './players/LazyVisual';

export default lazyVisual(() => import(/* webpackChunkName: "viz-partition-choice" */ './PartitionChoice'));
