import {lazyVisual} from './players/LazyVisual';

export default lazyVisual(() => import(/* webpackChunkName: "viz-pod-scheduler" */ './PodScheduler'));
